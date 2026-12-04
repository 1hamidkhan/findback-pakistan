"""Scaffolding for Phase 5 (not claimed complete in Phase 1). Preserves original text in DB;
this module only produces normalized forms for matching/search. Similar names do not establish identity."""
import re, unicodedata
URDU_TO_LATIN = {"احمد":"ahmad","محمد":"muhammad","خان":"khan","علی":"ali","فاطمہ":"fatima","حسن":"hassan","حسین":"hussain","عمر":"umar","عثمان":"usman","بلال":"bilal","حمزہ":"hamza","زینب":"zainab","مریم":"maryam","عائشہ":"aisha","خالد":"khalid","طارق":"tariq","راشد":"rashid","شاہد":"shahid","ناصر":"nasir","عمران":"imran","اسد":"asad","وقاص":"waqas","عدنان":"adnan","سلمان":"salman","فیصل":"faisal","رضا":"raza","عباس":"abbas","حیدر":"haider","سکینہ":"sakina","رقیہ":"ruqayya","نور":"noor","پشاور":"peshawar","لاہور":"lahore","کراچی":"karachi"}
ENGLISH_VARIANTS = {"ahmed":"ahmad","mohammad":"muhammad","mohammed":"muhammad","muhammed":"muhammad","hussein":"hussain","uthman":"usman","fatimah":"fatima","ayesha":"aisha","aishah":"aisha","mariam":"maryam","khaled":"khalid","tarek":"tariq","belal":"bilal"}
_DIACRITICS=re.compile(r"[\u064b-\u0652\u0670]"); _UNIFY={"ي":"ی","ك":"ک","ه":"ہ","ة":"ہ","ى":"ی","ؤ":"و","ئ":"ی","أ":"ا","إ":"ا","آ":"ا"}
def normalize_text(text):
    if not text: return ""
    t=unicodedata.normalize("NFKC",str(text)); t=_DIACRITICS.sub("",t)
    for s,d in _UNIFY.items(): t=t.replace(s,d)
    t=t.lower(); t="".join(ch if (ch.isalnum() or ch.isspace()) else " " for ch in t)
    return " ".join(ENGLISH_VARIANTS.get(URDU_TO_LATIN.get(tok,tok),URDU_TO_LATIN.get(tok,tok)) for tok in t.split()).strip()
def normalize_name(text): return normalize_text(text)
