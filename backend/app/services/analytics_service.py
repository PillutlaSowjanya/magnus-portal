from sqlalchemy.ext.asyncio import AsyncSession

from app.models.employee import EmploymentStatus
from app.repositories.audit_repository import AuditRepository
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.role_repository import RoleRepository
from app.repositories.skill_repository import SkillRepository
from app.schemas.analytics import AnalyticsSummary, AuditLogRead, SkillDistributionItem
from app.schemas.employee import DepartmentHeadcount, StatusBreakdown
from app.services.employee_service import map_employee_row


class AnalyticsService:
    def __init__(self, session: AsyncSession) -> None:
        self.employees = EmployeeRepository(session)
        self.departments = DepartmentRepository(session)
        self.roles = RoleRepository(session)
        self.skills = SkillRepository(session)
        self.audits = AuditRepository(session)

    async def get_summary(self) -> AnalyticsSummary:
        total_employees = await self.employees.count_all()
        status_map = await self.employees.status_counts()
        avg_salary = await self.employees.average_salary()
        dept_rows = await self.employees.department_headcounts()
        recent_rows = await self.employees.recent_hires(limit=6)
        total_departments = await self.departments.count_all()
        total_roles = await self.roles.count_all()
        total_skills = await self.skills.count_all()
        skill_rows = await self.skills.distribution(limit=10)
        audit_rows, _ = await self.audits.list_logs(page=1, page_size=8)

        return AnalyticsSummary(
            total_employees=total_employees,
            active_employees=status_map.get(EmploymentStatus.ACTIVE, 0),
            onboarding_employees=status_map.get(EmploymentStatus.ONBOARDING, 0),
            on_leave_employees=status_map.get(EmploymentStatus.ON_LEAVE, 0),
            inactive_employees=status_map.get(EmploymentStatus.INACTIVE, 0),
            total_departments=total_departments,
            total_roles=total_roles,
            total_skills=total_skills,
            average_salary=avg_salary,
            department_headcount=[
                DepartmentHeadcount(department_id=d_id, department_name=d_name, count=count)
                for d_id, d_name, count in dept_rows
            ],
            status_breakdown=[
                StatusBreakdown(status=st, count=status_map.get(st, 0))
                for st in EmploymentStatus
            ],
            top_skills=[
                SkillDistributionItem(skill=name, category=category, count=cnt)
                for name, category, cnt in skill_rows
            ],
            recent_hires=[map_employee_row(row) for row in recent_rows],
            recent_activity=[
                AuditLogRead(
                    id=a.id,
                    actor_email=a.actor_email,
                    action=a.action,
                    entity_type=a.entity_type,
                    entity_id=a.entity_id,
                    details=a.details or {},
                    ip_address=a.ip_address,
                    created_at=a.created_at,
                )
                for a in audit_rows
            ],
        )

    async def get_skill_distribution(self, *, limit: int = 15) -> list[SkillDistributionItem]:
        rows = await self.skills.distribution(limit=limit)
        return [
            SkillDistributionItem(skill=name, category=category, count=cnt)
            for name, category, cnt in rows
        ]

    async def get_recent_activity(self, *, limit: int = 15) -> list[AuditLogRead]:
        rows, _ = await self.audits.list_logs(page=1, page_size=limit)
        return [
            AuditLogRead(
                id=a.id,
                actor_email=a.actor_email,
                action=a.action,
                entity_type=a.entity_type,
                entity_id=a.entity_id,
                details=a.details or {},
                ip_address=a.ip_address,
                created_at=a.created_at,
            )
            for a in rows
        ]
