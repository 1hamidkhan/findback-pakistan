"""Pydantic validation for every form/API (Sections 8-9, 26)."""
from datetime import date, time
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=200)
    email: EmailStr
    password: str = Field(min_length=8, max_length=200)
    role: str = Field(default="citizen_finder")
    preferred_language: str = "en"
    organization_name: Optional[str] = None
    organization_type: Optional[str] = None
    organization_city: Optional[str] = None
    organization_province: Optional[str] = None
    @field_validator("role")
    @classmethod
    def role_ok(cls, v):
        if v not in ("family_guardian","citizen_finder","organization"):
            raise ValueError("role must be family_guardian, citizen_finder or organization (admin cannot self-register)")
        return v
    @model_validator(mode="after")
    def org_fields(self):
        if self.role == "organization" and not (self.organization_name or "").strip():
            raise ValueError("organization_name is required for organization registration")
        return self

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)

class ProfileUpdateIn(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    preferred_language: Optional[str] = None

class PasswordResetRequestIn(BaseModel):
    email: EmailStr

class PasswordResetConfirmIn(BaseModel):
    token: str = Field(min_length=10)
    new_password: str = Field(min_length=8, max_length=200)

class AdminIssueResetIn(BaseModel):
    user_id: str

class RoleUpdateIn(BaseModel):
    role: str
    @field_validator("role")
    @classmethod
    def role_ok(cls, v):
        if v not in ("family_guardian","citizen_finder","organization","admin_verifier"):
            raise ValueError("invalid role")
        return v

class OrgDecisionIn(BaseModel):
    decision: str  # approve | reject
    notes: Optional[str] = None
    @field_validator("decision")
    @classmethod
    def dec_ok(cls, v):
        if v not in ("approve","reject"): raise ValueError("decision must be approve or reject")
        return v

class OrgMemberIn(BaseModel):
    user_id: str
    member_role: str = "member"

class ContactIn(BaseModel):
    value: str = Field(min_length=5, max_length=320)
    contact_type: str = "primary_mobile"
    is_primary: bool = False
    @field_validator("contact_type")
    @classmethod
    def ct_ok(cls, v):
        if v not in ("primary_mobile","alternative_mobile","email","address"): raise ValueError("invalid contact_type")
        return v

class CaseContactIn(ContactIn):
    pass

class CaseBase(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=300)
    father_name: Optional[str] = Field(default=None, max_length=300)
    mother_name: Optional[str] = Field(default=None, max_length=300)
    gender: str = "unknown"
    date_of_birth: Optional[date] = None
    estimated_age: Optional[int] = Field(default=None, ge=0, le=120)
    age_min: Optional[int] = Field(default=None, ge=0, le=120)
    age_max: Optional[int] = Field(default=None, ge=0, le=120)
    nationality: Optional[str] = None
    marital_status: Optional[str] = None
    nicknames: Optional[str] = None
    height_cm: Optional[float] = Field(default=None, gt=0, lt=300)
    weight_kg: Optional[float] = Field(default=None, gt=0, lt=500)
    skin_tone: Optional[str] = None
    hair_colour: Optional[str] = None
    hair_description: Optional[str] = None
    eye_colour: Optional[str] = None
    identifying_marks: Optional[str] = None
    clothing: Optional[str] = None
    other_physical: Optional[str] = None
    description: Optional[str] = None
    province: Optional[str] = None
    district: Optional[str] = None
    tehsil: Optional[str] = None
    city: Optional[str] = None
    town: Optional[str] = None
    village: Optional[str] = None
    union_council: Optional[str] = None
    location_detail: Optional[str] = None
    circumstances: Optional[str] = None
    event_date: Optional[date] = None
    event_time: Optional[time] = None
    reporter_name: Optional[str] = None
    reporter_relationship: Optional[str] = None
    preferred_contact_method: Optional[str] = None
    additional_details: Optional[str] = None
    safety_info: Optional[str] = None
    language: str = "en"
    field_status: dict = Field(default_factory=dict)
    contacts: list[CaseContactIn] = Field(default_factory=list)
    consent_given: bool = False
    accuracy_declaration: bool = False
    @field_validator("gender")
    @classmethod
    def gender_ok(cls, v):
        if v not in ("male","female","other","unknown"): raise ValueError("invalid gender")
        return v
    @field_validator("field_status")
    @classmethod
    def fs_ok(cls, v):
        for k, val in (v or {}).items():
            if val not in ("known","unknown","not_available","estimated"):
                raise ValueError(f"field_status[{k}] must be known/unknown/not_available/estimated")
        return v
    @model_validator(mode="after")
    def dates_ok(self):
        if self.event_date and self.event_date > date.today():
            raise ValueError("event_date cannot be in the future")
        if self.date_of_birth and self.date_of_birth > date.today():
            raise ValueError("date_of_birth cannot be in the future")
        if self.age_min is not None and self.age_max is not None and self.age_min > self.age_max:
            raise ValueError("age_min cannot exceed age_max")
        return self
    def resolved_age(self) -> Optional[int]:
        if self.estimated_age is not None: return self.estimated_age
        if self.age_min is not None and self.age_max is not None: return round((self.age_min + self.age_max) / 2)
        return self.age_min if self.age_min is not None else self.age_max

class MissingIn(CaseBase):
    last_seen_location: Optional[str] = None
    @model_validator(mode="after")
    def missing_required(self):
        if not (self.full_name or "").strip():
            raise ValueError("full_name is required for a missing person report")
        if not self.consent_given or not self.accuracy_declaration:
            raise ValueError("consent and accuracy declarations are required")
        return self

class FoundIn(CaseBase):
    finder_type: Optional[str] = None
    current_safety_status: Optional[str] = None
    care_arrangement: Optional[str] = None
    general_care_location: Optional[str] = None
    @model_validator(mode="after")
    def found_required(self):
        if not self.consent_given or not self.accuracy_declaration:
            raise ValueError("consent and accuracy declarations are required")
        return self

class CaseUpdateIn(BaseModel):
    """Partial update; all fields optional."""
    full_name: Optional[str] = None
    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    estimated_age: Optional[int] = Field(default=None, ge=0, le=120)
    nationality: Optional[str] = None
    marital_status: Optional[str] = None
    nicknames: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    skin_tone: Optional[str] = None
    hair_colour: Optional[str] = None
    hair_description: Optional[str] = None
    eye_colour: Optional[str] = None
    identifying_marks: Optional[str] = None
    clothing: Optional[str] = None
    other_physical: Optional[str] = None
    description: Optional[str] = None
    province: Optional[str] = None
    district: Optional[str] = None
    tehsil: Optional[str] = None
    city: Optional[str] = None
    town: Optional[str] = None
    village: Optional[str] = None
    union_council: Optional[str] = None
    location_detail: Optional[str] = None
    circumstances: Optional[str] = None
    event_date: Optional[date] = None
    event_time: Optional[time] = None
    additional_details: Optional[str] = None
    safety_info: Optional[str] = None
    field_status: Optional[dict] = None
    last_seen_location: Optional[str] = None
    finder_type: Optional[str] = None
    current_safety_status: Optional[str] = None
    care_arrangement: Optional[str] = None
    general_care_location: Optional[str] = None
    summary: str = Field(default="Case updated", max_length=1000)

class ClosureRequestIn(BaseModel):
    reason: str = Field(min_length=3, max_length=1000)

class CaseStatusIn(BaseModel):
    status: str
    @field_validator("status")
    @classmethod
    def st_ok(cls, v):
        if v not in ("active","matched","closed"): raise ValueError("invalid case status")
        return v

class MatchReviewIn(BaseModel):
    action: str  # start_review|request_info|approve|reject|close
    notes: Optional[str] = None
    @field_validator("action")
    @classmethod
    def act_ok(cls, v):
        if v not in ("start_review","request_info","approve","reject","close"): raise ValueError("invalid review action")
        return v

class VerificationReviewIn(BaseModel):
    action: str  # start_review|approve|reject|request_reverification
    notes: Optional[str] = None
    @field_validator("action")
    @classmethod
    def act_ok(cls, v):
        if v not in ("start_review","approve","reject","request_reverification"): raise ValueError("invalid verification action")
        return v

class MatchingRunIn(BaseModel):
    scope: str = "all"  # all only for admin re-run
