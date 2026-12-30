import re

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.skill_repository import SkillRepository
from app.schemas.csv_nlp import ParsedFilterResponse

STATUS_PATTERNS = {
    "on leave": "on_leave",
    "on_leave": "on_leave",
    "onboarding": "onboarding",
    "inactive": "inactive",
    "active": "active",
}

TYPE_PATTERNS = {
    "full time": "full_time",
    "full-time": "full_time",
    "full_time": "full_time",
    "part time": "part_time",
    "part-time": "part_time",
    "part_time": "part_time",
    "contractor": "contract",
    "contract": "contract",
    "intern": "intern",
}

DEPT_SYNONYMS = {
    "engineers": "engineering",
    "engineer": "engineering",
    "devs": "engineering",
    "hr": "human resources",
    "salespeople": "sales",
}


class NLPFilterService:
    """Deterministic natural-language filter parser backed by live DB catalogs."""

    def __init__(self, session: AsyncSession) -> None:
        self.departments = DepartmentRepository(session)
        self.skills = SkillRepository(session)
        self.employees = EmployeeRepository(session)

    async def parse(self, raw_query: str) -> ParsedFilterResponse:
        q = raw_query.strip()
        lower = f" {q.lower()} "
        explanation: list[str] = []

        status = None
        for phrase, value in STATUS_PATTERNS.items():
            if re.search(rf"\b{re.escape(phrase)}\b", lower):
                status = value
                explanation.append(f"status = {value}")
                lower = re.sub(rf"\b{re.escape(phrase)}\b", " ", lower)
                break

        emp_type = None
        for phrase, value in TYPE_PATTERNS.items():
            if re.search(rf"\b{re.escape(phrase)}\b", lower):
                emp_type = value
                explanation.append(f"employment_type = {value}")
                lower = re.sub(rf"\b{re.escape(phrase)}\b", " ", lower)
                break

        # Departments
        dept_id = None
        dept_name = None
        all_depts = await self.departments.list_all()
        for dept, _ in all_depts:
            if re.search(rf"\b{re.escape(dept.name.lower())}\b", lower):
                dept_id = str(dept.id)
                dept_name = dept.name
                explanation.append(f"department = {dept.name}")
                lower = re.sub(rf"\b{re.escape(dept.name.lower())}\b", " ", lower)
                break
        if not dept_id:
            for syn, target in DEPT_SYNONYMS.items():
                if re.search(rf"\b{re.escape(syn)}\b", lower):
                    match = next((d for d, _ in all_depts if d.name.lower() == target), None)
                    if match:
                        dept_id = str(match.id)
                        dept_name = match.name
                        explanation.append(f"department = {match.name} (from '{syn}')")
                        lower = re.sub(rf"\b{re.escape(syn)}\b", " ", lower)
                        break

        # Skills from live catalog
        matched_skill = None
        skill_rows = await self.skills.list_with_counts(limit=200)
        for skill_obj, _ in sorted(skill_rows, key=lambda pair: -len(pair[0].name)):
            if re.search(rf"\b{re.escape(skill_obj.name.lower())}\b", lower):
                matched_skill = skill_obj.name
                explanation.append(f"skill = {skill_obj.name}")
                lower = re.sub(rf"\b{re.escape(skill_obj.name.lower())}\b", " ", lower)
                break

        # Cities & countries from live employees
        matched_city = None
        for city in await self.employees.distinct_cities(limit=100):
            if re.search(rf"\b{re.escape(city.lower())}\b", lower):
                matched_city = city
                explanation.append(f"city = {city}")
                lower = re.sub(rf"\b{re.escape(city.lower())}\b", " ", lower)
                break

        matched_country = None
        for country in await self.employees.distinct_countries(limit=100):
            if re.search(rf"\b{re.escape(country.lower())}\b", lower):
                matched_country = country
                explanation.append(f"country = {country}")
                lower = re.sub(rf"\b{re.escape(country.lower())}\b", " ", lower)
                break

        # Strip filler words for residual search
        stop_words = {"in", "with", "from", "and", "or", "for", "who", "know", "knows", "the", "all", "show", "find", "me", "employees", "people", "staff"}
        residual_tokens = [tok for tok in re.findall(r"[a-zA-Z0-9@.+-]+", lower) if tok not in stop_words]
        residual_search = " ".join(residual_tokens).strip() or None
        if residual_search:
            explanation.append(f"search = '{residual_search}'")

        return ParsedFilterResponse(
            raw_query=q,
            search=residual_search,
            status=status,
            employment_type=emp_type,
            department_name=dept_name,
            department_id=dept_id,
            country=matched_country,
            city=matched_city,
            skill=matched_skill,
            explanation=explanation,
        )
