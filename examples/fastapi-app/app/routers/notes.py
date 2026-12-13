from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Note, User
from ..schemas import NoteIn
from ..security import get_current_user

router = APIRouter(prefix="/notes", tags=["notes"])


@router.get("/")
def list_notes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Note).where(Note.owner_id == user.id)).all()


@router.post("/")
def create_note(payload: NoteIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = Note(owner_id=user.id, title=payload.title, body=payload.body)
    db.add(note)
    db.commit()
    return note


@router.get("/{note_id}")
def read_note(note_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = db.get(Note, note_id)
    if note is None:
        raise HTTPException(status_code=404, detail="Note not found")
    return note
