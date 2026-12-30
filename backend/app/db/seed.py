import asyncio
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models import (
    AuditLog,
    Department,
    Employee,
    EmploymentStatus,
    EmploymentType,
    Gender,
    JobRole,
    Skill,
    SubscriptionPlan,
    SubscriptionStatus,
    User,
    UserRole,
    UserSubscription,
)

DEPARTMENTS = [
    ("ENG", "Engineering", "Core product engineering, platform infrastructure, and QA."),
    ("PRD", "Product", "Product strategy, discovery, UX design, and roadmap delivery."),
    ("HRS", "Human Resources", "Talent acquisition, onboarding, payroll, and people ops."),
    ("FIN", "Finance", "FP&A, accounting, compliance, and vendor management."),
    ("SLS", "Sales", "Enterprise growth, partnerships, and customer success."),
]

ROLES = [
    ("ENG-SWE", "Software Engineer", "Mid", "ENG", "Full-stack web and API engineering."),
    ("ENG-SR", "Senior Software Engineer", "Senior", "ENG", "System design and technical leadership."),
    ("ENG-QA", "QA Automation Engineer", "Mid", "ENG", "End-to-end and API test automation."),
    ("ENG-DEV", "DevOps Engineer", "Senior", "ENG", "CI/CD, cloud infrastructure, and observability."),
    ("PRD-PM", "Product Manager", "Senior", "PRD", "End-to-end product lifecycle ownership."),
    ("PRD-UX", "UX Designer", "Mid", "PRD", "Design systems, research, and prototyping."),
    ("HRS-BP", "HR Business Partner", "Senior", "HRS", "Employee relations and organizational planning."),
    ("HRS-REC", "Talent Recruiter", "Mid", "HRS", "Hiring pipelines and candidate experience."),
    ("FIN-ANL", "Financial Analyst", "Mid", "FIN", "Forecasting, budgeting, and variance reporting."),
    ("SLS-AE", "Account Executive", "Senior", "SLS", "Enterprise deal execution and renewals."),
]

PLANS = [
    (
        "free",
        "Starter Free",
        "Essential employee directory and basic reporting for small teams.",
        Decimal("0.00"),
        50,
        False,
        False,
        ["Up to 50 employees", "Standard directory grid", "CSV export", "More Menu playground"],
    ),
    (
        "pro",
        "Growth Pro",
        "Advanced bulk CSV workflows, NLP filtering, and rich analytics.",
        Decimal("49.00"),
        500,
        True,
        True,
        [
            "Up to 500 employees",
            "Bulk CSV import with validation",
            "Natural-language smart filter",
            "Skill analytics & audit trail",
        ],
    ),
    (
        "enterprise",
        "Enterprise Suite",
        "Unlimited capacity, RBAC admin suite, and full governance controls.",
        Decimal("199.00"),
        100000,
        True,
        True,
        [
            "Unlimited employees",
            "Full Admin & Audit Explorer",
            "Priority SLA & SSO readiness",
            "All Pro features included",
        ],
    ),
]

SKILL_CATEGORIES = {
    "Python": "Backend",
    "FastAPI": "Backend",
    "PostgreSQL": "Database",
    "SQLAlchemy": "Backend",
    "Alembic": "Database",
    "Redis": "Database",
    "React": "Frontend",
    "TypeScript": "Frontend",
    "Tailwind CSS": "Frontend",
    "TanStack Table": "Frontend",
    "Vite": "Frontend",
    "Playwright": "QA",
    "pytest": "QA",
    "Selenium": "QA",
    "Docker": "DevOps",
    "Kubernetes": "DevOps",
    "Terraform": "DevOps",
    "AWS": "Cloud",
    "CI/CD": "DevOps",
    "SQL": "Data",
    "Figma": "Design",
}

EMPLOYEES = [
    ("EMP-0001", "Aarav", "Sharma", "aarav.sharma@magnusportal.com", "+91-9876501001", Gender.MALE, "India", "Hyderabad", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2022, 3, 14), Decimal("145000.00"), ["Python", "FastAPI", "PostgreSQL", "AWS"], "ENG", "ENG-SR"),
    ("EMP-0002", "Priya", "Nair", "priya.nair@magnusportal.com", "+91-9876501002", Gender.FEMALE, "India", "Bengaluru", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2022, 7, 1), Decimal("138000.00"), ["React", "TypeScript", "Tailwind CSS", "Playwright"], "ENG", "ENG-SR"),
    ("EMP-0003", "Marcus", "Vance", "marcus.vance@magnusportal.com", "+1-415-555-0103", Gender.MALE, "United States", "San Francisco", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2021, 11, 8), Decimal("152000.00"), ["Product Strategy", "SQL", "Roadmapping"], "PRD", "PRD-PM"),
    ("EMP-0004", "Elena", "Rostova", "elena.rostova@magnusportal.com", "+44-20-7946-0104", Gender.FEMALE, "United Kingdom", "London", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2023, 1, 16), Decimal("112000.00"), ["HRIS", "Talent Ops", "Employee Relations"], "HRS", "HRS-BP"),
    ("EMP-0005", "Daniel", "Kim", "daniel.kim@magnusportal.com", "+1-212-555-0105", Gender.MALE, "United States", "New York", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2023, 4, 3), Decimal("118000.00"), ["Excel", "FP&A", "Financial Modeling", "SQL"], "FIN", "FIN-ANL"),
    ("EMP-0006", "Sofia", "Mendes", "sofia.mendes@magnusportal.com", "+351-21-555-0106", Gender.FEMALE, "Portugal", "Lisbon", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2023, 6, 12), Decimal("98000.00"), ["Figma", "Design Systems", "User Research"], "PRD", "PRD-UX"),
    ("EMP-0007", "Rohan", "Kulkarni", "rohan.kulkarni@magnusportal.com", "+91-9876501007", Gender.MALE, "India", "Pune", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2023, 8, 21), Decimal("104000.00"), ["Playwright", "pytest", "Selenium", "CI/CD"], "ENG", "ENG-QA"),
    ("EMP-0008", "Hannah", "Lindqvist", "hannah.lindqvist@magnusportal.com", "+46-8-555-0108", Gender.FEMALE, "Sweden", "Stockholm", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2023, 9, 4), Decimal("134000.00"), ["Kubernetes", "Terraform", "Docker", "AWS"], "ENG", "ENG-DEV"),
    ("EMP-0009", "Lucas", "Meyer", "lucas.meyer@magnusportal.com", "+49-30-555-0109", Gender.MALE, "Germany", "Berlin", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2024, 1, 8), Decimal("121000.00"), ["Salesforce", "Enterprise Sales", "Negotiation"], "SLS", "SLS-AE"),
    ("EMP-0010", "Ananya", "Reddy", "ananya.reddy@magnusportal.com", "+91-9876501010", Gender.FEMALE, "India", "Hyderabad", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2024, 2, 19), Decimal("96000.00"), ["React", "TypeScript", "TanStack Table", "Vite"], "ENG", "ENG-SWE"),
    ("EMP-0011", "Liam", "O'Connor", "liam.oconnor@magnusportal.com", "+353-1-555-0111", Gender.MALE, "Ireland", "Dublin", EmploymentStatus.ON_LEAVE, EmploymentType.FULL_TIME, date(2024, 4, 1), Decimal("109000.00"), ["Python", "SQLAlchemy", "Redis", "PostgreSQL"], "ENG", "ENG-SWE"),
    ("EMP-0012", "Maya", "Patel", "maya.patel@magnusportal.com", "+1-512-555-0112", Gender.FEMALE, "United States", "Austin", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2024, 5, 13), Decimal("94000.00"), ["Sourcing", "LinkedIn Recruiter", "Onboarding"], "HRS", "HRS-REC"),
    ("EMP-0013", "Kenji", "Takahashi", "kenji.takahashi@magnusportal.com", "+81-3-5555-0113", Gender.MALE, "Japan", "Tokyo", EmploymentStatus.ACTIVE, EmploymentType.CONTRACT, date(2024, 7, 22), Decimal("126000.00"), ["Docker", "Prometheus", "Grafana", "Linux"], "ENG", "ENG-DEV"),
    ("EMP-0014", "Chloe", "Dubois", "chloe.dubois@magnusportal.com", "+33-1-5555-0114", Gender.FEMALE, "France", "Paris", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2024, 9, 2), Decimal("102000.00"), ["Figma", "Accessibility", "Prototyping"], "PRD", "PRD-UX"),
    ("EMP-0015", "Vikram", "Iyer", "vikram.iyer@magnusportal.com", "+91-9876501015", Gender.MALE, "India", "Chennai", EmploymentStatus.ONBOARDING, EmploymentType.FULL_TIME, date(2026, 11, 2), Decimal("89000.00"), ["FastAPI", "Python", "Alembic", "Docker"], "ENG", "ENG-SWE"),
    ("EMP-0016", "Zoe", "Bennett", "zoe.bennett@magnusportal.com", "+61-2-5555-0116", Gender.FEMALE, "Australia", "Sydney", EmploymentStatus.ONBOARDING, EmploymentType.FULL_TIME, date(2026, 11, 16), Decimal("115000.00"), ["Enterprise Sales", "HubSpot", "SaaS"], "SLS", "SLS-AE"),
    ("EMP-0017", "Omar", "Hassan", "omar.hassan@magnusportal.com", "+971-4-555-0117", Gender.MALE, "UAE", "Dubai", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 3, 10), Decimal("119000.00"), ["Accounting", "ERP", "Compliance", "Excel"], "FIN", "FIN-ANL"),
    ("EMP-0018", "Neha", "Verma", "neha.verma@magnusportal.com", "+91-9876501018", Gender.FEMALE, "India", "Gurugram", EmploymentStatus.INACTIVE, EmploymentType.PART_TIME, date(2023, 2, 6), Decimal("62000.00"), ["Manual QA", "API Testing", "Postman"], "ENG", "ENG-QA"),
    ("EMP-0019", "Ethan", "Brooks", "ethan.brooks@magnusportal.com", "+1-312-555-0119", Gender.MALE, "United States", "Chicago", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 6, 9), Decimal("128000.00"), ["Analytics", "Product Discovery", "A/B Testing"], "PRD", "PRD-PM"),
    ("EMP-0020", "Kavya", "Menon", "kavya.menon@magnusportal.com", "+91-9876501020", Gender.FEMALE, "India", "Kochi", EmploymentStatus.ONBOARDING, EmploymentType.INTERN, date(2026, 12, 1), Decimal("38000.00"), ["HTML", "CSS", "JavaScript", "React"], "ENG", "ENG-SWE"),
    ("EMP-0021", "Noah", "Alvarez", "noah.alvarez@magnusportal.com", "+1-303-555-0121", Gender.MALE, "United States", "Denver", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 1, 14), Decimal("131000.00"), ["Python", "AWS", "Terraform", "Docker"], "ENG", "ENG-DEV"),
    ("EMP-0022", "Isabella", "Rossi", "isabella.rossi@magnusportal.com", "+39-02-5550-0122", Gender.FEMALE, "Italy", "Milan", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 4, 21), Decimal("107000.00"), ["React", "TypeScript", "Figma", "CSS"], "PRD", "PRD-UX"),
    ("EMP-0023", "Siddharth", "Rao", "siddharth.rao@magnusportal.com", "+91-9876501023", Gender.MALE, "India", "Hyderabad", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 8, 11), Decimal("114000.00"), ["Python", "FastAPI", "Playwright", "pytest"], "ENG", "ENG-QA"),
    ("EMP-0024", "Grace", "Okafor", "grace.okafor@magnusportal.com", "+44-161-555-0124", Gender.FEMALE, "United Kingdom", "Manchester", EmploymentStatus.ACTIVE, EmploymentType.FULL_TIME, date(2025, 10, 6), Decimal("123000.00"), ["Enterprise Sales", "Salesforce", "Negotiation"], "SLS", "SLS-AE"),
]


async def seed() -> None:
    settings = get_settings()
    async with AsyncSessionLocal() as session:
        # 1. Subscription Plans
        plan_map: dict[str, SubscriptionPlan] = {}
        for code, name, desc, price, max_emp, csv_ok, nlp_ok, features in PLANS:
            existing = (
                await session.execute(select(SubscriptionPlan).where(SubscriptionPlan.code == code))
            ).scalar_one_or_none()
            if not existing:
                existing = SubscriptionPlan(
                    code=code,
                    name=name,
                    description=desc,
                    monthly_price=price,
                    max_employees=max_emp,
                    csv_import_enabled=csv_ok,
                    nlp_search_enabled=nlp_ok,
                    features=features,
                )
                session.add(existing)
                await session.flush()
            plan_map[code] = existing

        # 2. Users + default subscriptions
        users_spec = [
            (settings.seed_admin_email, "Portal Administrator", settings.seed_admin_password, UserRole.ADMIN, "enterprise"),
            (settings.seed_hr_email, "Sarah Jenkins (HR)", settings.seed_hr_password, UserRole.HR, "pro"),
            (settings.seed_user_email, "Alex Rivera", settings.seed_user_password, UserRole.EMPLOYEE, "free"),
            ("training@jalaacademy.com", "JALA Training User", "jobprogram", UserRole.EMPLOYEE, "pro"),
        ]
        admin_user: User | None = None
        for email, name, password, role, plan_code in users_spec:
            existing_user = (
                await session.execute(select(User).where(func.lower(User.email) == email.lower()))
            ).scalar_one_or_none()
            if not existing_user:
                existing_user = User(
                    email=email.lower(),
                    full_name=name,
                    hashed_password=hash_password(password),
                    role=role,
                    is_active=True,
                )
                session.add(existing_user)
                await session.flush()
            sub = (
                await session.execute(
                    select(UserSubscription).where(UserSubscription.user_id == existing_user.id)
                )
            ).scalar_one_or_none()
            if not sub:
                session.add(
                    UserSubscription(
                        user_id=existing_user.id,
                        plan_id=plan_map[plan_code].id,
                        status=SubscriptionStatus.ACTIVE,
                    )
                )
            if role == UserRole.ADMIN:
                admin_user = existing_user

        # 3. Departments
        dept_map: dict[str, Department] = {}
        for code, name, desc in DEPARTMENTS:
            existing = (
                await session.execute(select(Department).where(Department.code == code))
            ).scalar_one_or_none()
            if not existing:
                existing = Department(code=code, name=name, description=desc, is_active=True)
                session.add(existing)
                await session.flush()
            dept_map[code] = existing

        # 4. Roles
        role_map: dict[str, JobRole] = {}
        for code, title, level, dept_code, desc in ROLES:
            existing = (
                await session.execute(select(JobRole).where(JobRole.code == code))
            ).scalar_one_or_none()
            if not existing:
                existing = JobRole(
                    code=code,
                    title=title,
                    level=level,
                    description=desc,
                    department_id=dept_map[dept_code].id,
                )
                session.add(existing)
                await session.flush()
            role_map[code] = existing

        # 5. Skills helper
        skill_cache: dict[str, Skill] = {}

        async def get_or_create_skill(skill_name: str) -> Skill:
            key = skill_name.lower()
            if key in skill_cache:
                return skill_cache[key]
            found = (
                await session.execute(select(Skill).where(func.lower(Skill.name) == key))
            ).scalar_one_or_none()
            if not found:
                found = Skill(name=skill_name, category=SKILL_CATEGORIES.get(skill_name, "General"))
                session.add(found)
                await session.flush()
            skill_cache[key] = found
            return found

        # 6. Employees
        seeded_count = 0
        for (
            emp_code,
            first_name,
            last_name,
            email,
            mobile,
            gender,
            country,
            city,
            status,
            emp_type,
            hire_date,
            salary,
            skills,
            dept_code,
            role_code,
        ) in EMPLOYEES:
            existing_emp = (
                await session.execute(select(Employee).where(Employee.employee_code == emp_code))
            ).scalar_one_or_none()
            if not existing_emp:
                skill_objs = [await get_or_create_skill(s) for s in skills]
                emp = Employee(
                    employee_code=emp_code,
                    first_name=first_name,
                    last_name=last_name,
                    email=email,
                    mobile=mobile,
                    gender=gender,
                    country=country,
                    city=city,
                    status=status,
                    employment_type=emp_type,
                    hire_date=hire_date,
                    salary=salary,
                    department_id=dept_map[dept_code].id,
                    role_id=role_map[role_code].id,
                    skill_items=skill_objs,
                )
                session.add(emp)
                seeded_count += 1

        if seeded_count > 0 and admin_user:
            session.add(
                AuditLog(
                    actor_id=admin_user.id,
                    actor_email=admin_user.email,
                    action="seed.completed",
                    entity_type="system",
                    details={"employees_seeded": seeded_count, "departments": len(DEPARTMENTS)},
                    ip_address="127.0.0.1",
                )
            )

        await session.commit()
    print(f"Seed completed successfully ({seeded_count} new employees added).")


if __name__ == "__main__":
    asyncio.run(seed())
