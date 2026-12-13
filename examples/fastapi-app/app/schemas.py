from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: str = "user"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class NoteIn(BaseModel):
    title: str
    body: str


class OrderIn(BaseModel):
    product_id: int
    quantity: int
