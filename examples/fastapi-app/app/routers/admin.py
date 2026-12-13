from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, User
from ..security import require_admin

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/users")
def list_users(db: Session = Depends(get_db)):
    return [{"id": u.id, "email": u.email, "role": u.role} for u in db.scalars(select(User)).all()]


@router.get("/orders")
def list_orders(db: Session = Depends(get_db)):
    return db.scalars(select(Order)).all()
