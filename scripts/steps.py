"""Împarte un pas lung în pași scurți, câte o propoziție; folosit de parse.py (română) și i18n_build.py (traduceri)."""
import re
SP = re.compile(r'(?<=[^\W_]|[)%”"])\.\s+(?=[^\W\da-z_]|[¿¡\d])')
def split(s):
    a = [x.strip() for x in SP.split(s.strip()) if x.strip()]
    if len(a) < 2: return [s.strip()]
    return [x if x[-1] in '.!?' else x + '.' for x in a]
