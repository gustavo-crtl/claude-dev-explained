from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, Product, User
from ..schemas import OrderIn
from ..security import get_current_user

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/")
def create_order(payload: OrderIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    product = db.get(Product, payload.product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    # The price always comes from the database, never from the request.
    total = product.price * payload.quantity
    order = Order(user_id=user.id, product_id=product.id, quantity=payload.quantity, total=total)
    db.add(order)
    db.commit()
    return {"id": order.id, "total": float(order.total), "status": order.status}


@router.get("/")
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Order).where(Order.user_id == user.id)).all()
