"""Section 20 tables. Contact info lives ONLY in contact_numbers, never on case tables.
Original user text is preserved; normalized_* columns store search/matching forms (Section 5).
field_status JSON maps field name -> known/unknown/not_available/estimated (Section 10).
Unknown fields must not create negative matching scores (enforced in Phase 5 engine).
case_photos is storage-only and is NEVER used for matching.
No OTP table exists anywhere (Section 17).
"""
import uuid
from datetime import datetime, timezone, date, time
from sqlalchemy import String, Integer, Float, Date, Time, DateTime, ForeignKey, CheckConstraint, UniqueConstraint, Index, JSON, Boolean, Text, LargeBinary
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import Uuid
from ..database.session import Base

def now(): return datetime.now(timezone.utc)

class SoftDeleteMixin:
    is_deleted: Mapped[bool]=mapped_column(Boolean, default=False, nullable=False)
    deleted_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True), nullable=True)

class TimestampMixin:
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, nullable=False)
    updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, onupdate=now, nullable=False)

class User(SoftDeleteMixin, TimestampMixin, Base):
    __tablename__="users"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str]=mapped_column(String(200), nullable=False)
    email: Mapped[str]=mapped_column(String(320), unique=True, nullable=False, index=True)
    password_hash: Mapped[str]=mapped_column(String(500), nullable=False)
    role: Mapped[str]=mapped_column(String(30), nullable=False, default="citizen_finder")
    preferred_language: Mapped[str]=mapped_column(String(5), nullable=False, default="en")
    is_active: Mapped[bool]=mapped_column(Boolean, default=True, nullable=False)
    __table_args__=(CheckConstraint("role IN ('family_guardian','citizen_finder','organization','admin_verifier')", name="ck_user_role"),)

class Organization(SoftDeleteMixin, TimestampMixin, Base):
    __tablename__="organizations"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str]=mapped_column(String(300), nullable=False)
    org_type: Mapped[str]=mapped_column(String(30), nullable=False, default="other")
    approval_status: Mapped[str]=mapped_column(String(20), nullable=False, default="pending")  # manual approval before institutional privileges
    city: Mapped[str|None]=mapped_column(String(150), nullable=True)
    province: Mapped[str|None]=mapped_column(String(150), nullable=True)
    created_by: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    __table_args__=(CheckConstraint("org_type IN ('hospital','police','orphanage','shelter','child_protection','other')", name="ck_org_type"),
                    CheckConstraint("approval_status IN ('pending','approved','rejected')", name="ck_org_approval"))

class OrganizationMember(TimestampMixin, Base):
    __tablename__="organization_members"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("organizations.id"), nullable=False, index=True)
    user_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    member_role: Mapped[str]=mapped_column(String(50), nullable=False, default="member")
    is_approved: Mapped[bool]=mapped_column(Boolean, default=False, nullable=False)
    __table_args__=(UniqueConstraint("organization_id","user_id", name="uq_org_member"),)

class CaseIdSequence(Base):
    """Counter approach for FB-M-YYYY-000001 / FB-F-YYYY-000001 (per kind+year row, incremented in a transaction)."""
    __tablename__="case_id_sequences"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    kind: Mapped[str]=mapped_column(String(10), nullable=False)  # M or F
    year: Mapped[int]=mapped_column(Integer, nullable=False)
    last_value: Mapped[int]=mapped_column(Integer, nullable=False, default=0)
    __table_args__=(UniqueConstraint("kind","year", name="uq_case_seq"),)

class CaseFieldsMixin:
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    case_id: Mapped[str]=mapped_column(String(20), unique=True, nullable=False, index=True)
    # Personal (original text preserved; *_normalized for matching/search). Found name may be unknown -> nullable.
    full_name: Mapped[str|None]=mapped_column(String(300), nullable=True)
    normalized_name: Mapped[str|None]=mapped_column(String(300), nullable=True, index=True)
    father_name: Mapped[str|None]=mapped_column(String(300), nullable=True)
    normalized_father_name: Mapped[str|None]=mapped_column(String(300), nullable=True, index=True)
    mother_name: Mapped[str|None]=mapped_column(String(300), nullable=True)
    normalized_mother_name: Mapped[str|None]=mapped_column(String(300), nullable=True, index=True)
    date_of_birth: Mapped[date|None]=mapped_column(Date, nullable=True)
    estimated_age: Mapped[int|None]=mapped_column(Integer, nullable=True)
    nationality: Mapped[str|None]=mapped_column(String(100), nullable=True)
    marital_status: Mapped[str|None]=mapped_column(String(50), nullable=True)
    nicknames: Mapped[str|None]=mapped_column(Text, nullable=True)
    gender: Mapped[str]=mapped_column(String(20), nullable=False, default="unknown")
    # Physical
    height_cm: Mapped[float|None]=mapped_column(Float, nullable=True)
    weight_kg: Mapped[float|None]=mapped_column(Float, nullable=True)
    skin_tone: Mapped[str|None]=mapped_column(String(100), nullable=True)
    hair_colour: Mapped[str|None]=mapped_column(String(100), nullable=True)
    hair_description: Mapped[str|None]=mapped_column(Text, nullable=True)
    eye_colour: Mapped[str|None]=mapped_column(String(100), nullable=True)
    identifying_marks: Mapped[str|None]=mapped_column(Text, nullable=True)
    clothing: Mapped[str|None]=mapped_column(Text, nullable=True)
    other_physical: Mapped[str|None]=mapped_column(Text, nullable=True)
    description: Mapped[str|None]=mapped_column(Text, nullable=True)
    normalized_description: Mapped[str|None]=mapped_column(Text, nullable=True)
    # Location hierarchy
    province: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    district: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    tehsil: Mapped[str|None]=mapped_column(String(150), nullable=True)
    city: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    town: Mapped[str|None]=mapped_column(String(150), nullable=True)
    village: Mapped[str|None]=mapped_column(String(150), nullable=True)
    union_council: Mapped[str|None]=mapped_column(String(150), nullable=True)
    normalized_province: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    normalized_district: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    normalized_tehsil: Mapped[str|None]=mapped_column(String(150), nullable=True)
    normalized_city: Mapped[str|None]=mapped_column(String(150), nullable=True, index=True)
    normalized_town: Mapped[str|None]=mapped_column(String(150), nullable=True)
    normalized_village: Mapped[str|None]=mapped_column(String(150), nullable=True)
    closure_requested: Mapped[bool]=mapped_column(Boolean, default=False, nullable=False)
    location_detail: Mapped[str|None]=mapped_column(Text, nullable=True)
    circumstances: Mapped[str|None]=mapped_column(Text, nullable=True)
    event_date: Mapped[date|None]=mapped_column(Date, nullable=True)
    event_time: Mapped[time|None]=mapped_column(Time, nullable=True)
    # Reporter (contact numbers themselves go to contact_numbers)
    reporter_name: Mapped[str|None]=mapped_column(String(200), nullable=True)
    reporter_relationship: Mapped[str|None]=mapped_column(String(100), nullable=True)
    preferred_contact_method: Mapped[str|None]=mapped_column(String(50), nullable=True)
    additional_details: Mapped[str|None]=mapped_column(Text, nullable=True)
    safety_info: Mapped[str|None]=mapped_column(Text, nullable=True)
    language: Mapped[str]=mapped_column(String(5), nullable=False, default="en")
    field_status: Mapped[dict]=mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str]=mapped_column(String(20), nullable=False, default="active", index=True)
    created_by: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)

class MissingCase(CaseFieldsMixin, SoftDeleteMixin, TimestampMixin, Base):
    __tablename__="missing_cases"
    last_seen_location: Mapped[str|None]=mapped_column(Text, nullable=True)
    organization_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("organizations.id"), nullable=True, index=True)
    __table_args__=(CheckConstraint("estimated_age IS NULL OR (estimated_age>=0 AND estimated_age<=120)", name="ck_missing_age"),
                    CheckConstraint("gender IN ('male','female','other','unknown')", name="ck_missing_gender"),
                    CheckConstraint("status IN ('active','matched','closed')", name="ck_missing_status"),
                    Index("ix_missing_norm_loc","normalized_name","province","district","city"))

class FoundCase(CaseFieldsMixin, SoftDeleteMixin, TimestampMixin, Base):
    __tablename__="found_cases"
    finder_type: Mapped[str|None]=mapped_column(String(50), nullable=True)
    finder_organization_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("organizations.id"), nullable=True)
    current_safety_status: Mapped[str|None]=mapped_column(String(100), nullable=True)
    care_arrangement: Mapped[str|None]=mapped_column(Text, nullable=True)
    responsible_organization_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("organizations.id"), nullable=True)
    general_care_location: Mapped[str|None]=mapped_column(String(200), nullable=True)  # general area only; never exact location of children/vulnerable publicly
    __table_args__=(CheckConstraint("estimated_age IS NULL OR (estimated_age>=0 AND estimated_age<=120)", name="ck_found_age"),
                    CheckConstraint("gender IN ('male','female','other','unknown')", name="ck_found_gender"),
                    CheckConstraint("status IN ('active','matched','closed')", name="ck_found_status"),
                    Index("ix_found_norm_loc","normalized_name","province","district","city"))

class ContactNumber(TimestampMixin, Base):
    __tablename__="contact_numbers"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("users.id"), nullable=True, index=True)
    missing_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("missing_cases.id"), nullable=True, index=True)
    found_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("found_cases.id"), nullable=True, index=True)
    contact_type: Mapped[str]=mapped_column(String(30), nullable=False, default="primary_mobile")
    value: Mapped[str]=mapped_column(String(1000), nullable=False)  # Fernet-encrypted at rest (Phase 9)
    masked_value: Mapped[str|None]=mapped_column(String(100), nullable=True)  # e.g. ***123 for list views
    verification_status: Mapped[str]=mapped_column(String(40), nullable=False, default="Pending")
    is_primary: Mapped[bool]=mapped_column(Boolean, default=False, nullable=False)
    __table_args__=(CheckConstraint("verification_status IN ('Pending','Under Review','Verified','Rejected','Reverification Required')", name="ck_contact_verification"),)

class CasePhoto(TimestampMixin, Base):
    """Storage-only. Photos are NEVER used for matching, facial recognition, or image similarity."""
    __tablename__="case_photos"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    missing_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("missing_cases.id"), nullable=True, index=True)
    found_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("found_cases.id"), nullable=True, index=True)
    storage_path: Mapped[str]=mapped_column(String(500), nullable=False)
    # Photo bytes when PHOTO_STORAGE=db (PostgreSQL bytea). Null for file storage.
    # Storage-only: bytes are NEVER used for matching or image analysis.
    data: Mapped[bytes|None]=mapped_column(LargeBinary, nullable=True)
    uploaded_by: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    is_public: Mapped[bool]=mapped_column(Boolean, default=False, nullable=False)
    content_type: Mapped[str|None]=mapped_column(String(100), nullable=True)
    size_bytes: Mapped[int|None]=mapped_column(Integer, nullable=True)
    original_filename: Mapped[str|None]=mapped_column(String(300), nullable=True)

class PossibleMatch(TimestampMixin, Base):
    __tablename__="possible_matches"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    missing_case_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("missing_cases.id"), nullable=False, index=True)
    found_case_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("found_cases.id"), nullable=False, index=True)
    final_score: Mapped[float]=mapped_column(Float, nullable=False)
    per_field_scores: Mapped[dict]=mapped_column(JSON, nullable=False, default=dict)
    available_fields: Mapped[list]=mapped_column(JSON, nullable=False, default=list)
    missing_fields: Mapped[list]=mapped_column(JSON, nullable=False, default=list)
    conflicting_fields: Mapped[list]=mapped_column(JSON, nullable=False, default=list)
    algorithm_version: Mapped[str]=mapped_column(String(50), nullable=False, default="weighted-v1")
    version: Mapped[int]=mapped_column(Integer, nullable=False, default=1)  # increments on re-matching; reviews preserved
    calculated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, nullable=False)
    status: Mapped[str]=mapped_column(String(50), nullable=False, default="New Candidate", index=True)
    __table_args__=(UniqueConstraint("missing_case_id","found_case_id", name="uq_possible_match_pair"),
                    CheckConstraint("final_score>=0 AND final_score<=100", name="ck_match_score"),
                    CheckConstraint("status IN ('New Candidate','Pending Admin Review','Under Review','More Information Required','Verified by Authorized Reviewer','Rejected','Closed')", name="ck_match_status"))

class MatchReview(TimestampMixin, Base):
    __tablename__="match_reviews"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    possible_match_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("possible_matches.id"), nullable=False, index=True)
    reviewer_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    decision: Mapped[str]=mapped_column(String(50), nullable=False)
    notes: Mapped[str|None]=mapped_column(Text, nullable=True)
    reviewed_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, nullable=False)

class Notification(TimestampMixin, Base):
    """DB-backed in-app notifications only (MVP). No SMS/WhatsApp/email claims."""
    __tablename__="notifications"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str]=mapped_column(String(200), nullable=False)
    body: Mapped[str]=mapped_column(Text, nullable=False)
    status: Mapped[str]=mapped_column(String(20), nullable=False, default="unread")
    related_entity_type: Mapped[str|None]=mapped_column(String(100), nullable=True)
    related_entity_id: Mapped[str|None]=mapped_column(String(100), nullable=True)
    read_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True), nullable=True)

class CaseUpdate(TimestampMixin, Base):
    __tablename__="case_updates"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    missing_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("missing_cases.id"), nullable=True, index=True)
    found_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("found_cases.id"), nullable=True, index=True)
    updated_by: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False)
    summary: Mapped[str]=mapped_column(Text, nullable=False)

class ConsentRecord(TimestampMixin, Base):
    __tablename__="consent_records"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    missing_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("missing_cases.id"), nullable=True)
    found_case_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("found_cases.id"), nullable=True)
    consent_given: Mapped[bool]=mapped_column(Boolean, nullable=False, default=False)
    accuracy_declaration: Mapped[bool]=mapped_column(Boolean, nullable=False, default=False)
    consent_text_version: Mapped[str]=mapped_column(String(50), nullable=False, default="v1")

class AdminVerification(TimestampMixin, Base):
    """Manual admin mobile verification only (Section 17). No OTP."""
    __tablename__="admin_verifications"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    contact_number_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("contact_numbers.id"), nullable=False, index=True)
    verifier_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("users.id"), nullable=True)
    status: Mapped[str]=mapped_column(String(40), nullable=False, default="Pending")
    notes: Mapped[str|None]=mapped_column(Text, nullable=True)
    verified_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True), nullable=True)
    __table_args__=(CheckConstraint("status IN ('Pending','Under Review','Verified','Rejected','Reverification Required')", name="ck_admin_verification_status"),)

class VerificationLog(TimestampMixin, Base):
    __tablename__="verification_logs"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    admin_verification_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("admin_verifications.id"), nullable=False, index=True)
    actor_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("users.id"), nullable=True)
    action: Mapped[str]=mapped_column(String(100), nullable=False)
    detail: Mapped[str|None]=mapped_column(Text, nullable=True)

class AuditLog(TimestampMixin, Base):
    __tablename__="audit_logs"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    actor_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str]=mapped_column(String(100), nullable=False, index=True)
    entity_type: Mapped[str]=mapped_column(String(100), nullable=False)
    entity_id: Mapped[str]=mapped_column(String(100), nullable=False)
    detail: Mapped[str|None]=mapped_column(Text, nullable=True)

class TokenDenylist(Base):
    """Server-side logout: revoked JWT ids (Phase 2)."""
    __tablename__="token_denylist"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    jti: Mapped[str]=mapped_column(String(100), unique=True, nullable=False, index=True)
    user_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    expires_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, nullable=False)

class PasswordResetToken(Base):
    """Hashed, expiring, single-use reset tokens (Phase 2). Raw token never stored."""
    __tablename__="password_reset_tokens"
    id: Mapped[uuid.UUID]=mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID]=mapped_column(Uuid, ForeignKey("users.id"), nullable=False, index=True)
    token_hash: Mapped[str]=mapped_column(String(100), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True), nullable=True)
    issued_by_admin_id: Mapped[uuid.UUID|None]=mapped_column(Uuid, ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, nullable=False)
