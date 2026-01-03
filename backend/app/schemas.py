# from typing import Optional, Literal
# from pydantic import BaseModel, Field

# Priority = Literal["Low", "Med", "High"]
# Status = Literal["Todo", "In-Progress", "Done"]

# class ProjectCreate(BaseModel):
#     name: str = Field(min_length=1, max_length=200)

# class ProjectRead(BaseModel):
#     id: int
#     name: str

# class TaskCreate(BaseModel):
#     title: str = Field(min_length=1, max_length=300)
#     description: Optional[str] = None
#     status: Status = "Todo"
#     priority: Priority = "Med"

# class TaskRead(BaseModel):
#     id: int
#     title: str
#     description: Optional[str] = None
#     status: Status
#     priority: Priority
#     project_id: int

# class TaskUpdate(BaseModel):
#     title: Optional[str] = Field(None, min_length=1, max_length=300)
#     description: Optional[str] = None
#     status: Optional[Status] = None
#     priority: Optional[Priority] = None

# class AIIntakeRequest(BaseModel):
#     input: str = Field(min_length=1, max_length=2000)

# class AIIntakeResponse(BaseModel):
#     title: str
#     priority: Priority

from typing import Optional, Literal, List
from pydantic import BaseModel, Field

TaskStatus = Literal["Todo", "In-Progress", "Done"]

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)

class ProjectOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    priority: int = Field(ge=1, le=3, description="1=High 2=Medium 3=Low")
    status: TaskStatus = "Todo"

class TaskPatch(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    priority: Optional[int] = Field(default=None, ge=1, le=3)
    status: Optional[TaskStatus] = None

class TaskOut(BaseModel):
    id: int
    project_id: int
    title: str
    priority: int
    status: str

    class Config:
        from_attributes = True

class AIIntakeIn(BaseModel):
    text: str = Field(min_length=1, max_length=10_000)

class AIIntakeOut(BaseModel):
    title: str
    priority: int
