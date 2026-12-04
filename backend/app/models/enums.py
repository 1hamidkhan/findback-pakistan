import enum
class Role(str, enum.Enum):
    family_guardian="family_guardian"; citizen_finder="citizen_finder"; organization="organization"; admin_verifier="admin_verifier"
class OrganizationType(str, enum.Enum):
    hospital="hospital"; police="police"; orphanage="orphanage"; shelter="shelter"; child_protection="child_protection"; other="other"
class ApprovalStatus(str, enum.Enum):
    pending="pending"; approved="approved"; rejected="rejected"
class Gender(str, enum.Enum):
    male="male"; female="female"; other="other"; unknown="unknown"
class CaseStatus(str, enum.Enum):
    active="active"; matched="matched"; closed="closed"
class MatchStatus(str, enum.Enum):
    new_candidate="New Candidate"; pending_admin_review="Pending Admin Review"; under_review="Under Review"
    more_information_required="More Information Required"; verified="Verified by Authorized Reviewer"; rejected="Rejected"; closed="Closed"
class VerificationStatus(str, enum.Enum):
    pending="Pending"; under_review="Under Review"; verified="Verified"; rejected="Rejected"; reverification_required="Reverification Required"
class FieldStatus(str, enum.Enum):
    known="known"; unknown="unknown"; not_available="not_available"; estimated="estimated"
class ContactType(str, enum.Enum):
    primary_mobile="primary_mobile"; alternative_mobile="alternative_mobile"; email="email"; address="address"
class NotificationStatus(str, enum.Enum):
    unread="unread"; read="read"
