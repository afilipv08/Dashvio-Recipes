#!/usr/bin/env python3
"""Merge data/raw_*.json (exported from Notion) into data/recipes.json:
parse ingredient quantities, derive tags (protein, diet, speed, meal) and shopping aisles.
Everything derived is computed from the recipe text; nothing is invented."""
import re
import json, glob, re, unicodedata, sys, os
from steps import split as split_step
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

FR = {'½': .5, '¼': .25, '¾': .75}
UNITS = {'g': 'g', 'kg': 'kg', 'ml': 'ml', 'l': 'l', 'linguriță': 'linguriță', 'lingurițe': 'linguriță', 'lingură': 'lingură', 'linguri': 'lingură',
         'felii': 'felie', 'felie': 'felie', 'litru': 'l', 'litri': 'l', 'cățel': 'cățel', 'căței': 'cățel', 'mână': 'mână'}

# canonical shopping names: (regex on folded text) -> (canonical name, aisle)
NEW_CANON = [
 (r'foi de vita|frunze de vita', 'foi de viță murate', 'conserve'),
 (r'ardei iute|chili proaspat|jalapeno', 'ardei iute', 'legume'),
 (r'muschi de vita', 'mușchi de vită', 'carne'), (r'vita|rasol|antricot', 'carne de vită', 'carne'), (r'miel', 'carne de miel', 'carne'),
 (r'cotlet de pui|pulpe|pulpa|bucati de pui', 'pulpe de pui', 'carne'), (r'aripioare', 'aripioare de pui', 'carne'),
 (r'porc|ceafa', 'carne de porc', 'carne'), (r'bacon|slanina', 'bacon', 'carne'), (r'pancetta|guanciale', 'pancetta', 'carne'), (r'sunca|prosciutto', 'șuncă', 'carne'),
 (r'carnati|chorizo|pepperoni', 'cârnați', 'carne'), (r'carne tocata', 'carne tocată', 'carne'), (r'\brata\b', 'rață', 'carne'),
 (r'calamar|sepie', 'calmar', 'peste'), (r'midii|scoici', 'midii', 'peste'), (r'anchois|ansoa', 'anșoa', 'conserve'), (r'file de peste|merluciu|dorada|biban|bacalau', 'file de pește alb', 'peste'),
 (r'somon pentru sushi|somon proaspat', 'somon', 'peste'), (r'nori|alge', 'alge nori', 'conserve'),
 (r'lapte de cocos', 'lapte de cocos', 'conserve'), (r'^unt\b|^unt de vaci', 'unt', 'lactate'), (r'unt de arahide', 'unt de arahide', 'bacanie'), (r'mascarpone', 'mascarpone', 'lactate'),
 (r'frisca|smantana pentru frisca', 'frișcă', 'lactate'), (r'parmezan|pecorino|grana', 'parmezan / pecorino', 'lactate'), (r'mozzarella', 'mozzarella', 'lactate'), (r'ricotta', 'ricotta', 'lactate'),
 (r'gorgonzola|branza albastra', 'gorgonzola', 'lactate'), (r'cheddar|gouda|emmental|gruyere|cascaval', 'cașcaval', 'lactate'), (r'halloumi', 'halloumi', 'lactate'), (r'paneer', 'paneer', 'lactate'),
 (r'cream cheese|branza crema|philadelphia', 'cremă de brânză', 'lactate'), (r'^feta', 'feta', 'lactate'), (r'^ghee', 'ghee', 'lactate'), (r'galbenus', 'ou (gălbenușuri)', 'lactate'),
 (r'ceapa verde|ceapa de apa|ceapa primavara', 'ceapă verde', 'legume'), (r'praz', 'praz', 'legume'), (r'telina', 'țelină', 'legume'), (r'shiitake', 'ciuperci shiitake', 'legume'),
 (r'hribi', 'hribi uscați', 'conserve'), (r'conopida', 'conopidă', 'legume'), (r'sparanghel', 'sparanghel', 'legume'), (r'pastarnac', 'păstârnac', 'legume'), (r'dovleac', 'dovleac', 'legume'),
 (r'pak choi|varza chinezeasca', 'pak choi', 'legume'), (r'germeni', 'germeni de fasole', 'legume'), (r'mango|ananas|capsuni|zmeura|afine|visine|piersic|struguri|portocal|rodie|para\b|mere\b|mar\b|pere\b|banane?\b', None, 'legume'),
 (r'coriandru proaspat|^coriandru$|frunze de coriandru', 'coriandru proaspăt', 'ierburi'), (r'rozmarin proaspat|salvie proaspata|cimbru proaspat|tarhon', None, 'ierburi'), (r'rozmarin|salvie', None, 'ierburi'),
 (r'faina', 'făină', 'bacanie'), (r'zahar pudra', 'zahăr pudră', 'bacanie'), (r'zahar brun', 'zahăr brun', 'bacanie'), (r'zahar', 'zahăr', 'bacanie'), (r'drojdie', 'drojdie', 'bacanie'),
 (r'praf de copt', 'praf de copt', 'bacanie'), (r'bicarbonat', 'bicarbonat', 'bacanie'), (r'ciocolata', 'ciocolată neagră', 'bacanie'), (r'cacao', 'cacao', 'bacanie'),
 (r'vanilie', 'extract de vanilie', 'bacanie'), (r'amidon', 'amidon de porumb', 'bacanie'), (r'pesmet', 'pesmet', 'bacanie'), (r'miere', 'miere', 'bacanie'), (r'sirop', 'sirop de arțar', 'bacanie'),
 (r'gelatina', 'gelatină', 'bacanie'), (r'piscoturi|savoiardi|biscuiti', 'piscoturi / biscuiți', 'bacanie'), (r'migdale', 'migdale', 'cereale'), (r'fistic', 'fistic', 'cereale'),
 (r'stafide', 'stafide', 'bacanie'), (r'nuca de cocos|cocos ras', 'cocos ras', 'bacanie'), (r'cafea|espresso', 'cafea', 'bacanie'), (r'tahini', 'tahini', 'conserve'),
 (r'masline', 'măsline', 'conserve'), (r'capere', 'capere', 'conserve'), (r'rosii in conserva|rosii cubulete|rosii decojite|rosii la conserva', 'roșii la conservă', 'conserve'), (r'bulion|passata|sos de rosii', 'roșii pasate', 'conserve'),
 (r'otet', 'oțet', 'uleiuri'), (r'worcestershire', 'sos Worcestershire', 'uleiuri'), (r'sos de peste', 'sos de pește', 'uleiuri'), (r'sos de stridii', 'sos de stridii', 'uleiuri'), (r'teriyaki', 'sos teriyaki', 'uleiuri'),
 (r'gochujang', 'gochujang', 'uleiuri'), (r'pasta de curry|pasta de ardei|harissa', None, 'conserve'), (r'ketchup|maioneza|sriracha|tabasco|sos picant|sos bbq|sos barbecue|sos de soia', None, 'uleiuri'),
 (r'mustar', 'muștar', 'uleiuri'), (r'ulei de susan', 'ulei de susan', 'uleiuri'), (r'ulei de floarea|ulei vegetal|ulei de rapita|ulei de arahide|ulei pentru prajit', 'ulei vegetal', 'uleiuri'),
 (r'foi de lasagna|foi de lasagne', 'foi de lasagna', 'cereale'), (r'spaghete|penne|rigatoni|fusilli|tagliatelle|fettuccine|farfalle|linguine|macaroane|gnocchi', 'paste făinoase', 'cereale'),
 (r'orez arborio|orez pentru risotto', 'orez arborio', 'cereale'), (r'orez basmati', 'orez basmati', 'cereale'), (r'orez pentru sushi|orez sushi', 'orez pentru sushi', 'cereale'), (r'orez jasmine', 'orez jasmine', 'cereale'),
 (r'orez pentru paella|orez bomba|orez cu bob rotund', 'orez pentru paella', 'cereale'), (r'taitei de orez|taitei soba|taitei ramen|taitei udon|taitei chinezesti|taitei de ou|vermicelli', 'tăiței asiatici', 'cereale'),
 (r'foi de orez', 'foi de orez', 'cereale'), (r'tortilla', 'tortilla', 'panificatie'), (r'naan', 'pâine naan', 'panificatie'), (r'chifle|chifla|bun pentru', 'chifle pentru burger', 'panificatie'),
 (r'paine alba|paine de tip toast|paine toast|baghet|ciabatta', 'pâine albă', 'panificatie'), (r'foietaj', 'aluat foietaj', 'congelate'), (r'aluat de tarta|aluat pentru tarta', 'aluat pentru tartă', 'congelate'),
 (r'vin rosu|vin alb|^vin\b|vin sec', 'vin', 'bauturi'), (r'bere', 'bere', 'bauturi'), (r'vodca|rom\b|amaretto|lichior|coniac|brandy', None, 'bauturi'),
 (r'chimion|cimbru uscat', None, 'condimente'),
 (r'nucsoara|garam masala|dafin|paprika|sofran|cuisoare|sumac|cayenne|ras el hanout|anason|wasabi|cardamom|scortisoara', None, 'condimente'),
 (r'^supa|supa de|bulion', 'supă / bulion', 'conserve'), (r'\bcepe\b|cepe mari|cepe mici', 'ceapă', 'legume'), (r'vanata|vinete|vanete', 'vinete', 'legume'),
 (r'^alune|arahide', 'alune / arahide', 'cereale'), (r'^pin\b|pini\b', 'semințe de pin', 'cereale'), (r'muraturi|castraveti murati', 'murături', 'conserve'),
 (r'salsa|vinaigreta|sos dulce|dulceata|nutella|^gem\b|sos bbq', None, 'conserve'), (r'miso', 'pastă miso', 'conserve'), (r'^fructe', 'fructe de sezon', 'legume'),
 (r'foi de aluat|foi de filo|aluaturi pentru tarta', 'foi de aluat / filo', 'congelate'), (r'legume mixte', 'legume mixte', 'legume'), (r'lipii|lipie|\bpita\b', 'lipii / pita', 'panificatie'),
 (r'ridich', 'ridichi', 'legume'), (r'piepti de pui', 'piept de pui', 'carne'), (r'salata romana', 'salată verde', 'legume'), (r'orzo', 'orzo', 'cereale'),
 (r'bezele|curmale|^gris|nuca macinata|acid citric|matcha|kataifi|maia activa|^maia|aluat de choux', None, 'bacanie'), (r'chipsuri|crutoane|granola', None, 'bacanie'),
 (r'hoisin|worcestershire', None, 'uleiuri'), (r'sos burger|thousand island|dressing|sos verde|sos de carne|tzatziki|guacamole|cornison|hrean|kimchi|pasta laksa|pasta massaman|^bors|prajitura de peste|conserve de ton', None, 'conserve'),
 (r'fasole pinto|fasole', 'fasole fiartă', 'leguminoase'), (r'urad dal', 'urad dal', 'leguminoase'), (r'lesuntean|leustean', 'leuștean', 'ierburi'), (r'flori de soc', 'flori de soc', 'ierburi'),
 (r'prosecco|aperol|sidru|suc de merisoare|suc de fructul pasiunii|vodca|rom alb', None, 'bauturi'), (r'^zara', 'zară', 'lactate'), (r'five spice|cajun|pudra de sambar|pudra pav bhaji|pudra de tandoori', None, 'condimente'),
 (r'pastrama|crenvurst|afumatura', None, 'carne'), (r'tortellini', 'tortellini', 'cereale'), (r'tostadas|waffles|bagels', None, 'panificatie'), (r'mamaliga', 'mămăligă', 'cereale'),
 (r'ciresi|gutui|prune|fructul pasiunii', None, 'legume'), (r'castraveti', 'castraveți', 'legume'), (r'dovlecei', 'dovlecei', 'legume'), (r'fenicul|napi|salote|gogosari', None, 'legume'),
 (r'peste alb', 'file de pește alb', 'peste'), (r'cires', 'cireșe', 'legume'), (r'acai', 'acai congelat', 'congelate'), (r'^gheata', 'gheață', 'apa'),
 (r'tandoori|coriandru macinat', None, 'condimente'),
 (r'vitel|snitel', 'carne de vițel', 'carne'), (r'fasole la cuptor', 'fasole la cuptor (conservă)', 'conserve'), (r'arpagic', 'arpagic', 'ierburi'), (r'mirin', 'mirin', 'uleiuri'),
]
CANON = [
 (r'ton in apa', 'ton în apă', 'conserve'), (r'^ton', 'ton în apă', 'conserve'), (r'sardine', 'sardine conservate', 'conserve'),
 (r'fasole alba', 'fasole albă', 'leguminoase'), (r'fasole neagra', 'fasole neagră', 'leguminoase'), (r'fasole rosie', 'fasole roșie', 'leguminoase'),
 (r'fasole verde', 'fasole verde', 'legume'), (r'naut', 'năut', 'leguminoase'), (r'linte rosie', 'linte roșie', 'leguminoase'), (r'linte', 'linte', 'leguminoase'),
 (r'edamame', 'edamame', 'congelate'), (r'mazare', 'mazăre congelată', 'congelate'), (r'legume congelate', 'legume congelate pentru wok', 'congelate'),
 (r'piept de pui|^pui|carne tocata de pui|carne de pui', 'pui', 'carne'), (r'curcan', 'curcan', 'carne'), (r'somon', 'somon', 'peste'),
 (r'pastrav', 'păstrăv', 'peste'), (r'file de cod|^cod', 'cod', 'peste'), (r'costita|coaste', 'costiță afumată', 'carne'),
 (r'albus', 'ou (albușuri)', 'lactate'), (r'^ou', 'ou', 'lactate'), (r'iaurt grecesc', 'iaurt grecesc', 'lactate'), (r'iaurt', 'iaurt', 'lactate'), (r'skyr', 'skyr', 'lactate'),
 (r'cottage', 'brânză cottage', 'lactate'), (r'lapte', 'lapte', 'lactate'), (r'tofu', 'tofu', 'lactate'), (r'hummus', 'hummus', 'conserve'),
 (r'quinoa', 'quinoa', 'cereale'), (r'bulgur', 'bulgur', 'cereale'), (r'cuscus', 'cușcuș integral', 'cereale'), (r'orez', 'orez', 'cereale'),
 (r'paste', 'paste integrale', 'cereale'), (r'tai?tei', 'tăiței integrali', 'cereale'), (r'ovaz', 'ovăz', 'cereale'), (r'faina de ovaz', 'făină de ovăz', 'cereale'),
 (r'malai', 'mălai', 'cereale'), (r'crackers', 'crackers integrali', 'cereale'), (r'lipie', 'lipie integrală', 'panificatie'), (r'pita', 'pită integrală', 'panificatie'),
 (r'paine', 'pâine integrală', 'panificatie'), (r'cartof dulce', 'cartof dulce', 'legume'), (r'cartof', 'cartofi', 'legume'),
 (r'rosii pasate|rosii pasat', 'roșii pasate', 'conserve'), (r'rosii cherry', 'roșii cherry', 'legume'), (r'^rosi', 'roșii', 'legume'),
 (r'castravete', 'castraveți', 'legume'), (r'ardei copt', 'ardei copt', 'legume'), (r'ardei', 'ardei gras', 'legume'), (r'ceapa rosie', 'ceapă roșie', 'legume'),
 (r'ceapa', 'ceapă', 'legume'), (r'morcov', 'morcovi', 'legume'), (r'dovlecel', 'dovlecei', 'legume'), (r'broccoli', 'broccoli', 'legume'),
 (r'spanac', 'spanac', 'legume'), (r'rucola', 'rucola', 'legume'), (r'salata verde|^salata$', 'salată verde', 'legume'), (r'varza', 'varză', 'legume'),
 (r'ciuperci', 'ciuperci', 'legume'), (r'vinete', 'vinete coapte', 'legume'), (r'avocado', 'avocado', 'legume'), (r'lamai|lime', None, 'legume'),
 (r'mar mic|^mar$|^1 mar', 'mere', 'legume'), (r'fructe de padure', 'fructe de pădure', 'legume'), (r'nuci', 'nuci', 'cereale'), (r'chia', 'chia', 'cereale'),
 (r'porumb', 'porumb fără zahăr', 'conserve'), (r'^apa$|puțină apă|putina apa|^apa', 'apă', 'apa'), (r'susan', 'susan', 'condimente'), (r'ulei', 'ulei de măsline', 'uleiuri'), (r'sos de soia', 'sos de soia redus în sare', 'uleiuri'), (r'mustar', 'muștar', 'uleiuri'),
 (r'untura', 'untură', 'uleiuri'), (r'pasta de rosii', 'pastă de roșii', 'conserve'), (r'ghimbir', 'ghimbir', 'condimente'),
 (r'patrunjel', 'pătrunjel', 'ierburi'), (r'marar', 'mărar', 'ierburi'), (r'menta', 'mentă', 'ierburi'), (r'busuioc', 'busuioc', 'ierburi'),
 (r'feta|telemea|branza', 'brânză', 'lactate'), (r'mozzarella|ricotta|parmezan', 'brânză', 'lactate'), (r'smantana', 'smântână', 'lactate'),
 (r'creveti', 'creveți', 'peste'), (r'file de ton|^ton proaspat', 'ton proaspăt', 'peste'), (r'somon afumat', 'somon afumat', 'peste'),
 (r'sfecla', 'sfeclă roșie fiartă', 'legume'), (r'banan', 'banane', 'legume'), (r'^para|para mica', 'pere', 'legume'), (r'pepene', 'pepene verde', 'legume'),
 (r'seminte de dovleac', 'semințe de dovleac', 'cereale'), (r'^ghimbir', 'ghimbir', 'condimente'), (r'sos de soia', 'sos de soia', 'uleiuri'),
 (r'oregano|cimbru|curry|turmeric|boia|chimen|chili|piper|sare|scortisoara|usturoi', None, 'condimente'),
]
AISLES = {'legume': 'Legume și fructe', 'ierburi': 'Ierburi proaspete', 'carne': 'Carne', 'peste': 'Pește și fructe de mare', 'lactate': 'Lactate, ouă, tofu', 'cereale': 'Cereale, paste, semințe',
          'panificatie': 'Panificație', 'leguminoase': 'Leguminoase (fierte / conserve)', 'conserve': 'Conserve și sosuri', 'congelate': 'Congelate', 'uleiuri': 'Uleiuri, oțet și sosuri',
          'bacanie': 'Bacanie și coacere', 'condimente': 'Condimente', 'bauturi': 'Băuturi', 'apa': 'Apă', 'altele': 'Altele'}
SPICE = {'oregano': 'oregano', 'cimbru': 'cimbru', 'curry': 'curry', 'turmeric': 'turmeric', 'boia': 'boia', 'chimen': 'chimen', 'chili': 'chili', 'piper': 'piper', 'sare': 'sare',
         'scortisoara': 'scorțișoară', 'usturoi': 'usturoi', 'garam masala': 'garam masala', 'cardamom': 'cardamom', 'cuisoare': 'cuișoare', 'nucsoara': 'nucșoară', 'sumac': 'sumac', 'paprika': 'boia', 'sofran': 'șofran', 'dafin': 'dafin', 'cayenne': 'cayenne', 'ras el hanout': 'ras el hanout', 'five spice': 'cinci condimente chinezești', 'coriandru macinat': 'coriandru măcinat', 'rozmarin': 'rozmarin', 'salvie': 'salvie', 'tarhon': 'tarhon', 'anason': 'anason', 'mustar': 'muștar'}

# reguli verificate primele: nume care altfel ar fi prinse de un cuvânt din interior (ex. „ulei de măsline” → măsline)
FIRST_CANON = [
 (r'faina de migdale', 'făină de migdale', 'bacanie'), (r'ton proaspat', 'ton proaspăt', 'peste'), (r'ghimbir murat', 'ghimbir murat', 'conserve'), (r'apa minerala', 'apă minerală', 'bauturi'), (r'clatite chinezesti', 'clătite chinezești', 'panificatie'),
 (r'tequila|\bgin\b|campari|vermut|bourbon|triple sec|kirsch|vodca|lichior de cafea|rom alb', None, 'bauturi'), (r'angostura', 'angostura bitter', 'bauturi'), (r'crema de cocos', 'cremă de cocos', 'conserve'), (r'suc de ananas', 'suc de ananas', 'bauturi'),
 (r'topinambur', 'topinambur', 'legume'), (r'leurda', 'leurdă', 'legume'), (r'galangal', 'galangal', 'condimente'), (r'maghiran', 'maghiran', 'condimente'), (r'sangerete', 'sângerete', 'carne'), (r'manchego', 'manchego', 'lactate'),
 (r'faina de tapioca', 'făină de tapioca', 'bacanie'), (r'ulei de cocos', 'ulei de cocos', 'uleiuri'), (r'sirop de ghimbir', 'sirop de ghimbir', 'bacanie'), (r'mazare uscata', 'mazăre uscată', 'leguminoase'), (r'seminte de fenicul', 'semințe de fenicul', 'condimente'),
 (r'baton de vanilie', 'baton de vanilie', 'bacanie'), (r'supa crema de rosii', 'supă cremă de roșii', 'conserve'),
 (r'frunze de lime', 'frunze de lime kaffir', 'ierburi'), (r'supa de (vita|pui|peste|legume)|^supa$', 'supă / bulion', 'conserve'), (r'ulei de masline', 'ulei de măsline', 'uleiuri'), (r'^ulei$', 'ulei vegetal', 'uleiuri'),
 (r'unt de arahide', 'unt de arahide', 'bacanie'), (r'sos dulce de chili', 'sos dulce de chili', 'uleiuri'), (r'pulpe de rata', 'rață', 'carne'), (r'kebab', 'carne de kebab', 'carne'),
 (r'esenta de migdale', 'esență de migdale', 'bacanie'), (r'vin de orez', 'vin de orez', 'uleiuri'), (r'apa de trandafiri', 'apă de trandafiri', 'bacanie'), (r'sardine proaspete', 'sardine proaspete', 'peste'),
 (r'cartofi dulci', 'cartof dulce', 'legume'), (r'cepe verzi', 'ceapă verde', 'legume'), (r'cepe rosii', 'ceapă roșie', 'legume'), (r'^(coaja de )?portocal', 'portocale', 'legume'), (r'piure de mere', 'piure de mere', 'conserve'),
 (r'gem de caise', 'gem de caise', 'conserve'), (r'gem de prune', 'gem de prune', 'conserve'), (r'^gem\b', 'gem', 'conserve'), (r'melasa de rodie', 'melasă de rodie', 'conserve'), (r'sirop de pere', 'sirop de pere și mere', 'conserve'),
 (r'sirop auriu', 'sirop auriu', 'bacanie'), (r'sirop de zahar', 'sirop de zahăr', 'bacanie'), (r'pasta de fasole picanta', 'pastă de fasole picantă', 'conserve'), (r'fasole verde', 'fasole verde', 'legume'),
 (r'pudra de usturoi', 'pudră de usturoi', 'condimente'), (r'pasta de ardei iute', 'pastă de ardei iute', 'conserve'), (r'fulgi de ardei|ardei iute uscat', 'fulgi de ardei iute', 'condimente'),
 (r'peste afumat', 'pește afumat', 'peste'), (r'peste intreg', 'pește întreg', 'peste'), (r'caracatita', 'caracatiță', 'peste'), (r'calmar', 'calmar', 'peste'), (r'jamon', 'jamón serrano', 'carne'), (r'muschiulet', 'carne de porc', 'carne'),
 (r'^bob fiert', 'bob fiert', 'leguminoase'), (r'popcorn', 'boabe de popcorn', 'cereale'), (r'caise uscate', 'caise uscate', 'bacanie'), (r'cannelloni', 'cannelloni', 'cereale'), (r'castane de apa', 'castane de apă', 'conserve'),
 (r'chefir', 'chefir', 'lactate'), (r'coacaze', 'coacăze', 'legume'), (r'^mure$', 'mure', 'legume'), (r'kabsa', 'condiment kabsa', 'condimente'), (r'coriandru boabe', 'coriandru boabe', 'condimente'), (r'cuburi de gheata', 'gheață', 'apa'),
 (r'dulce de leche', 'dulce de leche', 'conserve'), (r'kataifi', 'fidea kataifi', 'congelate'), (r'^fidea', 'fidea', 'cereale'), (r'foi de placinta', 'foi de aluat / filo', 'congelate'), (r'foi de wonton', 'foi de wonton', 'congelate'),
 (r'freekeh', 'freekeh', 'cereale'), (r'schinduf', 'schinduf', 'condimente'), (r'^grau', 'grâu decorticat', 'cereale'), (r'ienibahar', 'ienibahar', 'condimente'), (r'^kale', 'kale', 'legume'), (r'mandarin', 'mandarine', 'legume'), (r'^mei$', 'mei', 'cereale'),
 (r'tamarind', 'pastă de tamarind', 'conserve'), (r'pate de ficat', 'pate de ficat', 'conserve'), (r'seminte de pin', 'semințe de pin', 'cereale'), (r'chimichurri', 'sos chimichurri', 'conserve'), (r'lemongrass', 'lemongrass', 'ierburi'), (r'salota', 'șalote', 'legume'),
 (r'crema de branza', 'cremă de brânză', 'lactate'), (r'branza de vaci', 'brânză de vaci', 'lactate'), (r'lapte batut', 'lapte bătut', 'lactate'), (r'lapte condensat', 'lapte condensat', 'bacanie'), (r'pasta de curry', 'pastă de curry', 'conserve'),
 (r'praf de budinca', 'praf de budincă de vanilie', 'bacanie'), (r'ornamente de ciocolata', 'ornamente de ciocolată', 'bacanie'), (r'masa harina', 'făină de porumb masa harina', 'bacanie'), (r'faina de hrisca', 'făină de hrișcă', 'bacanie'),
 (r'lizano', 'sos Lizano', 'uleiuri'), (r'paine lunga alba', 'pâine albă', 'panificatie'), (r'rosii uscate', 'roșii uscate', 'conserve'), (r'mazare pastai', 'mazăre păstăi', 'legume'),
]

def f_name(n): return re.sub(r'\s*\(.*?\)', '', n).strip()

def canon(name, qty):
    f = fold(name)
    f = re.sub(r'\(.*?\)', '', f).strip()
    for pat, c, aisle in FIRST_CANON:
        if re.search(pat, f): return (c or f_name(name)), aisle
    if re.search(r'lamai|lime', f):
        return ('lămâie' if 'lamai' in f else 'lime'), 'legume'
    for pat, c, aisle in NEW_CANON + CANON:
        if re.search(pat, f):
            if c is None:
                for k, v in SPICE.items():
                    if k in f: return v, ('legume' if k == 'usturoi' else 'condimente')
                return name, aisle
            return c, aisle
    return name.strip(), 'altele'

def parse_ing(line):
    raw = line.strip().rstrip('.')
    out = []
    # split lists like "Piper, pătrunjel, după gust"
    if re.match(r'^[A-Za-zăâîșțĂÂÎȘȚ]+(, [a-zăâîșț ]+)+$', raw) and ',' in raw and not re.search(r'\d', raw):
        parts = [p.strip() for p in raw.split(',') if p.strip() and p.strip() != 'după gust']
        return [one(p, optional=True) for p in parts]
    return [one(raw)]

NUMR = r'(\d*[½¼¾]|\d+(?:[.,]\d+)?)'
def num(s):   # „2½” → 2.5, „1,5” → 1.5
    return (float(s[:-1] or 0) + FR[s[-1]]) if s[-1] in FR else float(s.replace(',', '.'))

def one(raw, optional=False):
    s = raw.strip()
    note = ''
    m = re.match(r'^[Zz]eama de la (½|¼|\d+(?:[.,]\d+)?) (.+)$', s)
    if m:
        q = FR.get(m.group(1)) or float(m.group(1).replace(',', '.'))
        c, a = canon(m.group(2), q)
        return dict(raw=raw, qty=q, unit='', name='suc de ' + m.group(2), canon=c, aisle=a)
    qty = None; unit = ''; name = s
    m2 = re.match(r'^' + NUMR + r'\s+(g|kg|ml|l|litru|litri|linguriță|lingurițe|lingură|linguri|felii|felie|cățel|căței)\s+(.+)$', s)
    m3 = re.match(r'^' + NUMR + r'\s+(.+)$', s)
    m4 = re.match(r'^(?:o|1) mână de (.+)$', s)
    m5 = re.match(r'^1 vârf de (?:linguriță de )?(.+)$', s)
    if m2:
        qty = num(m2.group(1)); unit = UNITS[m2.group(2)]; name = m2.group(3)
    elif m4:
        qty = 1; unit = 'mână'; name = m4.group(1)
    elif m5:
        qty = 1; unit = 'vârf'; name = m5.group(1)
    elif m3:
        qty = num(m3.group(1)); name = m3.group(2)
    if re.match(r'^de ', name): name = name[3:]
    # "1 cartof dulce mediu (200 g)" : keep note
    pm = re.search(r'\((.*?)\)', name)
    if pm: note = pm.group(1); name = re.sub(r'\s*\(.*?\)', '', name).strip()
    c, a = canon(name, qty)
    d = dict(raw=raw, qty=qty, unit=unit, name=name, canon=c, aisle=a)
    if note: d['note'] = note
    if optional or qty is None and a in ('condimente', 'ierburi'): d['optional'] = True
    return d

PROT = [('vită', r'\bvita\b|muschi de vita|vitel|burta|antricot|pastrama'), ('miel', r'\bmiel\b'), ('creveți', r'creveti'), ('fructe de mare', r'caracatita|calmar|calamar|midii|scoici|sepie'), ('pui', r'\bpui\b|piept de pui'), ('curcan', r'curcan'), ('somon', r'somon'), ('păstrăv', r'pastrav'), ('cod', r'\bcod\b'), ('ton', r'\bton\b'),
        ('sardine', r'sardine'), ('ou', r'\bou\b|\boua\b|\balbus'), ('tofu', r'tofu'), ('porc', r'jamon|crenvurst|afumatura|costita|coaste|untura|\bporc\b|bacon|pancetta|guanciale|sunca|prosciutto|carnati|chorizo')]
LEG = r'\bbob fiert|naut|linte|fasole|edamame|mazare'
MEAT = r'sangerete|jamon|kebab|cabanos|muschiulet|pate de ficat|antricot|crenvurst|pastrama|afumatura|burta|vitel|snitel|\bpui\b|puiet|curcan|costita|coaste|untura|\bporc\b|\bvita\b|\bmiel\b|bacon|sunca|carnati|pancetta|guanciale|prosciutto|chorizo|slanina|\bcarne\b|aripioare|pulpe|pepperoni|\brata\b'
FISH = r'worcestershire|caracatita|calmar|peste afumat|peste intreg|supa de peste|sos de peste|prajitura de peste|somon|pastrav|\bcod\b|\bton\b|sardine|creveti|anchois|ansoa|calamar|midii|scoici|sepie|merluciu|dorada|biban|bacalau|file de peste'
DAIRY = r'manchego|piscoturi|bezele|aluat pentru tarta|telemea|chefir|stilton|dulce de leche|unt moale|maioneza|inghetata|galbenus|\bunt\b|mascarpone|parmezan|ricotta|halloumi|paneer|cascaval|cheddar|gorgonzola|frisca|ghee|pecorino|gruyere|emmental|gouda|miere|iaurt|skyr|cottage|lapte|\bou\b|\boua\b|albus|branza|feta|smantana|mozzarella'
COOK = r'\bfrige|gratar|plita|clocot|inabus|\bsos\w* fierbinte|fierb|cuptor|tigaie|prajest|incing|sotez|toast|coace|gateste|soteaz|rumene|calest|incalzeste|microunde|rumenest|conform ambalajului|hidrateaz|prepara bulgur|prepara orez'

def derive(r):
    text = fold(' '.join(r['ingredients'])).replace('germeni de fasole', 'germeni').replace('foi de vita', 'foi de vie').replace('frunze de vita', 'frunze de vie')
    steps = fold(' '.join(r['steps']))
    ptext = re.sub(r'supa de (pui|vita|peste|legume)( \w+)?', ' ', text)   # supa din ingrediente nu e sursă de proteină
    prot = [n for n, p in PROT if re.search(p, ptext)]
    if re.search(LEG, text): prot.append('leguminoase')
    if re.search(r'cottage|skyr|iaurt|mozzarella|parmezan|ricotta|halloumi|paneer|cascaval|mascarpone|feta', text) and not prot: prot.append('lactate')
    meat = bool(re.search(MEAT, text)); fish = bool(re.search(FISH, text)); dairy = bool(re.search(DAIRY, re.sub(r'(lapte|crema|smantana|iaurt) (praf )?de (cocos|migdale|soia|ovaz)|unt de (arahide|migdale)', ' ', text)))
    diet = 'carne' if meat else 'pește' if fish else ('vegan' if not dairy else 'vegetarian')
    mins = None
    if r.get('time'):
        m = re.match(r'(\d+)', r['time']); mins = int(m.group(1)) if m else None
    return dict(proteins=prot, diet=diet, minutes=mins, nocook=not re.search(COOK, steps))

BREAKFAST = {16, 22, 48}

# ---- advanced-filter attributes (orientative, derived from text) ----
GLUTEN = r'freekeh|foietaj|granola|\bgrau\b|rigatoni|cannelloni|baghet|wonton|placinta|\bpane\b|fettuccine|farfalle|macaroni|faina|paste|spaghete|penne|fusilli|linguine|tagliatelle|macaroane|lasagna|gnocchi|orzo|taitei|fidea|noodles|ramen|udon|cuscus|couscous|bulgur|orz\b|gris\b|seitan|paine|lipii|lipie|tortilla|pita|bagel|chifle|focaccia|aluat|foi de|crutoane|pesmet|panko|biscuiti|piscoturi|fursec|sos de soia|tamari|ovaz|fulgi de ovaz|tortellini|ravioli|naan|chapati|grisine|waffles|tostadas|bere|malț|malt|croissant|brioșă|briosa|clatite|pancake|wafe|cozonac|covrig|pizza|burger|bun\b|brioche|seitan|hoisin|worcestershire|kataifi|filo'
LACTOSE = r'manchego|aluat pentru tarta|foietaj|chefir|stilton|burduf|gouda|emmental|gruyere|dulce de leche|lapte batut|lapte condensat|\blapte\b|iaurt|branza|unt\b|\bunt |smantana|frisca|parmezan|mozzarella|mascarpone|ricotta|cascaval|ghee|zara|inghetata|paneer|feta|halloumi|cottage|skyr|kefir|crema de branza|cheddar|gorgonzola|pecorino|brie|camembert|telemea|urda|lapte condensat|caramel|ciocolata cu lapte|mascarpone|sos alb|bechamel|queso|cream cheese|labneh|burrata|unt de'
EGGS = r'inghetata de|mingi de inghetata|waffles|thousand island|sos burger|sos tartar|taitei de (casa|ou)|bagels|brioche|aluat pentru tarta|\bou\b|\boua\b|\bouă\b|galbenus|albus|maioneza|aioli|bezele|merengue|carbonara|tempura'
NUTS = r'granola|\bpin\b|\bnuci\b|\bnuca\b(?! de cocos)|migdale|alune|arahide|fistic|caju|pecan|macadamia|\bpini\b|nutella|praline|marzipan|tahini(?!x)|unt de arahide|unt de migdale|baklava|pesto'
SUGAR = r'dulce de leche|lapte condensat|zahar|miere|sirop|dulceata|\bgem\b|ciocolat|nutella|caramel|melasa|ketchup|sos bbq|sos dulce|piscoturi|biscuiti|fursec|inghetata|\bsuc de\b|cola\b|prosecco|aperol|\bvin\b|vin fiert|bere|lichior|vodca|rom alb|curmale|bezele|magiun|compot|sos hoisin|mirin|granola|sirop'
SPICY = r'sos picant|piper sichuan|habanero|iute|chili|harissa|cayenne|jalapeno|sriracha|gochujang|gochugaru|wasabi|pasta de curry|curry|tabasco|peperoncino|piper cayenne|chipotle|sambal|laksa|massaman|kimchi|ras el hanout|garam masala|paprika iute|hrean|cajun|five spice|tandoori|arrabbiata|diavola|ardei iute'
METHODS = [('cuptor', r'cuptor|coace|\bcopt|gratinat|la cuptor|airfryer|air fryer'), ('tigaie', r'tigaie|wok|sote|calit|rumeni|prajit|prajeste|rumenesti|griddle|plita'),
           ('fierbere', r'fierbe|fierb|fiert|oala|supa|tuci|inabus|tocana|la foc mic|aburi|abur|blanșează|blanseaza|infierb'), ('grătar', r'gratar|grill|barbecue|bbq|la gratar'),
           ('friteuză', r'friteuza|ulei incins|prajire in ulei|in ulei adanc|pane si prajit|prajiti in ulei|deep'), ('blender', r'blender|mixer|robot|procesor|piure cu blender|bate cu mixerul|mixeaza'),
           ('fără foc', r'^$')]

def attrs(r):
    text = re.sub(r'foi de (dafin|vita|varza)|faina de (tapioca|hrisca|porumb( masa harina)?|orez|migdale|naut)', ' ', fold(' '.join(r['ingredients']) + ' ' + r['title']))
    text_n = re.sub(r'lapte de (cocos|migdale|soia|ovaz|orez|caju)|unt de (arahide|migdale|cacao|shea|caju)|lapte praf de cocos|smantana de cocos|frisca de cocos|iaurt de (cocos|soia)|branza vegana|crema de cocos|unt de cocos', ' ', text)
    steps = fold(' '.join(r['steps']))
    fl = []
    if not re.search(GLUTEN, text): fl.append('fără gluten')
    if not re.search(LACTOSE, text_n): fl.append('fără lactoză')
    if not re.search(EGGS, text): fl.append('fără ouă')
    if not re.search(NUTS, text): fl.append('fără nuci')
    if not re.search(SUGAR, text): fl.append('fără zahăr adăugat')
    if re.search(SPICY, text): fl.append('picant')
    me = [m for m, pat in METHODS[:-1] if re.search(pat, steps)]
    if r.get('source'):   # friteuză doar când rețeta cere ulei pentru prăjit
        me = [m for m in me if m != 'friteuză'] + (['friteuză'] if 'ulei pentru prajit' in text else [])
    if r.get('nocook'): me = ['fără foc']
    elif not me: me = ['tigaie'] if re.search(r'incinge|incalz|amesteca', steps) else ['fierbere']
    return dict(flags=fl, methods=me)

def categorize(r):
    t = r['title'].lower()
    if r['meal'] == 'mic dejun': return 'mic-dejun'
    if re.search(r'\b(supă|supa|ciorbă|ciorba|borș|bors|cremă de)\b', t): return 'supe'
    if re.match(r'(sandviș|sandvis|wrap|pita|lipie)', t): return 'sandvisuri'
    if re.match(r'(salată|salata|bowl)', t) or ' bowl ' in t or t.startswith('bowl'): return 'salate'
    if re.search(r'(tocăniț|tocană|tocan|curry|chili|mâncare de|varză|fasole albă cu)', t): return 'mancare-gatita'
    if r.get('nocook'): return 'gustari'
    if r['diet'] in ('carne', 'pește'): return 'carne-peste'
    return 'cereale-vegetal'

def main():
    recs = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'raw_*.json'))):
        recs += json.load(open(f))
    ex = os.path.join(ROOT, 'data', 'extra.json')
    if os.path.exists(ex): recs += json.load(open(ex))
    for fx in sorted(glob.glob(os.path.join(ROOT, 'data', 'extra_*.json'))): recs += json.load(open(fx))
    # rețetele clasice care au o variantă cu sursă: ingrediente, pași și fotografie din aceeași pagină
    rf = os.path.join(ROOT, 'data', 'sourced', 'replace.json'); rep = json.load(open(rf, encoding='utf-8')) if os.path.exists(rf) else {}
    for r in recs:
        if str(r['n']) in rep: r.update(rep[str(r['n'])]); r.pop('level', None)
    # doar preparate celebre: numerele din exclude.json nu ajung pe site
    exc = set(json.load(open(os.path.join(ROOT, 'data', 'exclude.json')))); recs = [r for r in recs if r['n'] not in exc]
    recs.sort(key=lambda r: r['n'])
    for r in recs:
        r['steps_raw'] = r['steps']; r['steps'] = [x for s in r['steps'] for x in split_step(s)]
        ings = []
        for line in r['ingredients']:
            ings += parse_ing(line)
        r['ings'] = ings
        r.update(derive(r))
        r.update(attrs(r))
        r['meal'] = 'mic dejun' if (r['n'] in BREAKFAST or r.get('cat') == 'mic-dejun') else ('desert/gustare' if False else 'prânz / cină')
        r['cat'] = r.get('cat') or categorize(r)
        if r['cat'] == 'carne-peste' and re.match(r'(paste|spaghete|risotto|lasagna|pizza|gnocchi|penne)', r['title'].lower()): r['cat'] = 'paste'
        r['meal'] = {'desert': 'desert', 'bauturi': 'băutură', 'panificatie': 'patiserie', 'conserve': 'conserve'}.get(r['cat'], r['meal'])
        r.setdefault('cuisine', '')
        if not r.get('level'):
            m = r.get('minutes') or 30; n = len(r['ings'])
            r['level'] = 'Ușor' if (m <= 20 and n <= 8) else ('Mediu' if m <= 45 else 'Avansat')
        r['notion'] = ('https://app.notion.com/p/' + r['id']) if r.get('id') else None
        r.setdefault('cooked', False)
        r.setdefault('pack', None); r.setdefault('benefit', None)
    # fotografii Wikimedia Commons pentru rețetele compuse de Claude
    pf = os.path.join(ROOT, 'data', 'photos.json'); photos = json.load(open(pf, encoding='utf-8')) if os.path.exists(pf) else {}
    for r in recs:
        r.setdefault('source', None)
        ph = None if r['source'] else photos.get(str(r['n']))
        if ph:
            r['img'] = ph['img']; r['imgSource'] = None
            r['photo'] = {k: ph[k] for k in ('file', 'page', 'author', 'license', 'licenseUrl', 'item')}
        else:
            r.setdefault('photo', None)
    # fotografii profesionale păstrate în repo: au prioritate peste orice altă poză
    pro = json.load(open(os.path.join(ROOT, 'data', 'pro.json')))
    for r in recs:
        if str(r['n']) in pro: r.update(img='img/pro/%d.webp' % r['n'], thumb='img/pro/s/%d.webp' % r['n'], imgSource=None, photo=None)
    # regula site-ului: nicio rețetă fără fotografie și nicio fotografie folosită de două ori
    nop = [r['n'] for r in recs if not r.get('img')]; im = [r['img'] for r in recs]; tt = [fold(r['title']) for r in recs]
    assert not nop, ('fără fotografie (scripts/prune.py --nophoto)', nop)
    assert len(set(im)) == len(im), ('fotografie repetată', [r['n'] for r in recs if im.count(r['img']) > 1])
    assert len(set(tt)) == len(tt), ('titlu repetat', [r['n'] for r in recs if tt.count(fold(r['title'])) > 1])
    json.dump(recs, open(os.path.join(ROOT, 'data', 'recipes.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(AISLES, open(os.path.join(ROOT, 'data', 'aisles.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(recs), 'recipes')
    if '-v' in sys.argv:
        for r in recs:
            print(r['n'], r['title'], '|', r['diet'], r['proteins'], r['minutes'], 'nocook' if r['nocook'] else '')
            for i in r['ings']: print('    ', i['raw'], '->', i['qty'], i['unit'], '|', i['canon'], '|', i['aisle'])
if __name__ == '__main__': main()
