from fastapi import APIRouter

from app.api.v1 import admin, analytics, auth, employees, more, org, subscriptions

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(employees.router)
api_router.include_router(org.router)
api_router.include_router(analytics.router)
api_router.include_router(analytics.dashboard_router)
api_router.include_router(more.router)
api_router.include_router(subscriptions.router)
api_router.include_router(admin.router)
