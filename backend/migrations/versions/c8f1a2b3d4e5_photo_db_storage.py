"""Photo DB storage: case_photos.data (bytea) for PHOTO_STORAGE=db.

Revision ID: c8f1a2b3d4e5
Revises: b7c2d91e4a05
"""
from alembic import op
import sqlalchemy as sa

revision = "c8f1a2b3d4e5"
down_revision = "b7c2d91e4a05"
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column("case_photos", sa.Column("data", sa.LargeBinary(), nullable=True))

def downgrade() -> None:
    op.drop_column("case_photos", "data")
