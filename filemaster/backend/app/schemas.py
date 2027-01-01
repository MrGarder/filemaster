from pydantic import BaseModel, Field


class Login(BaseModel):
    email: str = Field(pattern=r"^\S+@\S+\.\S+$", max_length=200)
    password: str = Field(min_length=8, max_length=100)
class Register(Login): name: str = Field(min_length=2, max_length=80)
class Text(BaseModel): text: str = Field(min_length=1, max_length=1000)
class Consent(BaseModel): allow: bool
