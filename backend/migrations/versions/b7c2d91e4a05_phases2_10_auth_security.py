"""Phases 2-10: token denylist, password reset tokens, normalized columns, contact encryption fields.

Revision ID: b7c2d91e4a05
Revises: a55302e94b87
"""
from alembic import op
import sqlalchemy as sa

revision = "b7c2d91e4a05"
down_revision = "a55302e94b87"
branch_labels = None
depends_on = None

CASE_TABLES = ("missing_cases", "found_cases")

def upgrade() -> None:
    op.create_table("token_denylist",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("jti", sa.String(100), unique=True, nullable=False),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.create_index("ix_token_denylist_jti", "token_denylist", ["jti"])
    op.create_table("password_reset_tokens",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("token_hash", sa.String(100), unique=True, nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("issued_by_admin_id", sa.Uuid(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    for tbl in CASE_TABLES:
        op.add_column(tbl, sa.Column("normalized_mother_name", sa.String(300), nullable=True))
        for col in ("normalized_province","normalized_district","normalized_tehsil","normalized_city","normalized_town","normalized_village"):
            op.add_column(tbl, sa.Column(col, sa.String(150), nullable=True))
        op.add_column(tbl, sa.Column("closure_requested", sa.Boolean(), nullable=False, server_default=sa.false()))
    with op.batch_alter_table("missing_cases") as batch:
        batch.add_column(sa.Column("organization_id", sa.Uuid(), sa.ForeignKey("organizations.id", name="fk_missing_cases_organization_id"), nullable=True))
    op.add_column("contact_numbers", sa.Column("masked_value", sa.String(100), nullable=True))
    with op.batch_alter_table("contact_numbers") as batch:
        batch.alter_column("value", type_=sa.String(1000), existing_type=sa.String(320))
    op.add_column("case_photos", sa.Column("content_type", sa.String(100), nullable=True))
    op.add_column("case_photos", sa.Column("size_bytes", sa.Integer(), nullable=True))
    op.add_column("case_photos", sa.Column("original_filename", sa.String(300), nullable=True))
    op.add_column("possible_matches", sa.Column("version", sa.Integer(), nullable=False, server_default="1"))
    op.add_column("notifications", sa.Column("read_at", sa.DateTime(timezone=True), nullable=True))

def downgrade() -> None:
    op.drop_column("notifications", "read_at")
    op.drop_column("possible_matches", "version")
    for col in ("original_filename","size_bytes","content_type"):
        op.drop_column("case_photos", col)
    op.drop_column("contact_numbers", "masked_value")
    op.drop_column("missing_cases", "organization_id")
    for tbl in CASE_TABLES:
        op.drop_column(tbl, "closure_requested")
        for col in ("normalized_village","normalized_town","normalized_city","normalized_tehsil","normalized_district","normalized_province","normalized_mother_name"):
            op.drop_column(tbl, col)
    op.drop_table("password_reset_tokens")
    op.drop_table("token_denylist")
