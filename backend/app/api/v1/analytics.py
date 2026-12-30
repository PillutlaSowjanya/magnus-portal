from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.analytics import AnalyticsSummary, AuditLogRead, SkillDistributionItem
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytics"])
dashboard_router = APIRouter(prefix="/dashboard", tags=["Analytics"])


@dashboard_router.get("/summary", response_model=AnalyticsSummary)
async def get_dashboard_summary_alias(
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> AnalyticsSummary:
    return await AnalyticsService(session).get_summary()


@router.get("/summary", response_model=AnalyticsSummary)
async def get_summary(
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> AnalyticsSummary:
    return await AnalyticsService(session).get_summary()


@router.get("/skills", response_model=list[SkillDistributionItem])
async def get_skills_distribution(
    limit: int = Query(default=15, ge=1, le=50),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[SkillDistributionItem]:
    return await AnalyticsService(session).get_skill_distribution(limit=limit)


@router.get("/activity", response_model=list[AuditLogRead])
async def get_recent_activity(
    limit: int = Query(default=15, ge=1, le=50),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[AuditLogRead]:
    return await AnalyticsService(session).get_recent_activity(limit=limit)
