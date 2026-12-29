"""Plain English names for the animals the model knows, and the groups it falls back to when it isn't sure.

python animago/names.py names.json
Needs WordNet: python -m nltk.downloader wordnet
"""

import json
import sys
from nltk.corpus import wordnet as wn
from timm.data import ImageNetInfo

_info = ImageNetInfo('imagenet-12k')
S = [wn.synset_from_pos_and_offset('n', int(_info.index_to_label_name(i)[1:])) for i in range(_info.num_classes())]
animal, homo = wn.synset('animal.n.01'), wn.synset('homo.n.02')


def up(s):
    return {h for path in s.hypernym_paths() for h in path}


UP = [up(s) for s in S]
ANI = [i for i, u in enumerate(UP) if animal in u and homo not in u]

# Groups whose WordNet word is already the everyday word.
G = '''mammal bird fish reptile insect amphibian dog cat snake horse shark whale dolphin turtle lizard frog salamander butterfly moth beetle bee wasp ant fly spider owl parrot heron duck goose swan hawk eagle falcon vulture woodpecker pigeon wren thrush warbler finch swallow plover gull penguin squirrel rabbit hare mouse rat bat bear fox wolf deer antelope sheep goat monkey ape lemur seal kangaroo crab lobster snail coral ray salmon trout catfish mosquito grasshopper caterpillar kingfisher cuckoo puffin pheasant quail peafowl tortoise python viper cobra boa rattlesnake camel elephant giraffe zebra llama rhinoceros hippopotamus otter weasel badger skunk raccoon lynx leopard lion tiger terrier hound spaniel retriever poodle grebe egret pelican stork dove cockatoo hummingbird crow jay titmouse cicada dragonfly cockroach ladybug scorpion tick centipede octopus jellyfish starfish clam mussel worm bison pony beaver hedgehog porcupine mongoose wallaby sloth armadillo gorilla marmot chipmunk toucan rail grouse kite sandpiper auk merganser bunting shrike gecko chameleon newt eel flatfish mackerel perch iguana'''.split()
M = {
    'invertebrate': 'small creature',
    'passerine': 'songbird',
    'aquatic bird': 'water bird',
    'bird of prey': 'bird of prey',
    'gallinaceous bird': 'ground bird',
    'seabird': 'seabird',
    'waterfowl': 'waterfowl',
    'rodent': 'rodent',
    'primate': 'primate',
    'crustacean': 'crustacean',
    'mollusk': 'mollusk',
    'equine': 'horse or its relative',
    'bovine': 'cow or its relative',
    'cattle': 'cow',
    'carnivore': 'meat-eating mammal',
    'ungulate': 'hoofed mammal',
    'canine': 'dog or its relative',
    'feline': 'cat or its relative',
    'big cat': 'big cat',
    'wildcat': 'wild cat',
    'domestic cat': 'house cat',
    'leporid': 'rabbit or hare',
    'procyonid': 'raccoon or its relative',
    'arachnid': 'spider or its relative',
    'domestic fowl': 'farm bird',
    'chicken': 'chicken',
    'crocodilian reptile': 'crocodile or alligator',
    'true toad': 'toad',
    'tree toad': 'tree frog',
    'iguanid': 'iguana or its relative',
    'marsupial': 'marsupial',
    'cetacean': 'whale or dolphin',
    'swine': 'pig',
    'ass': 'donkey',
    'musteline mammal': 'weasel or its relative',
    'pinniped mammal': 'seal or its relative',
    'sea turtle': 'sea turtle',
    'great ape': 'great ape',
    'new world monkey': 'monkey',
    'lepidopterous insect': 'butterfly or moth',
    'larva': 'larva',
    'echinoderm': 'starfish or its relative',
    'new world sparrow': 'sparrow',
    'corvine bird': 'crow or its relative',
    'orthopterous insect': 'grasshopper or cricket',
    'ratite': 'big flightless bird',
    'shorebird': 'shorebird',
    'wading bird': 'wading bird',
    'sea lion': 'sea lion',
    'arthropod': 'insect or its relative',
    'spitz': 'spitz dog',
    'shepherd dog': 'sheepdog',
    'edentate': 'sloth or its relative',
    'viverrine': 'mongoose or civet',
    'cephalopod': 'octopus or squid',
    'gastropod': 'snail or slug',
    'swine': 'pig',
    'common iguana': 'green iguana',
    'ladybug': 'ladybug',
}
want = {**{g: g for g in G}, **M}
GROUP = {}
nodes = {a for i in ANI for a in UP[i] if animal in up(a)}
for w, plain in want.items():
    c = [n for n in nodes if any(l.lower().replace('_', ' ') == w for l in n.lemma_names())]
    if not c:
        print('missing', w)
        continue
    # The widest meaning that is an animal.
    n = max(c, key=lambda n: (sum(n in UP[i] for i in ANI), -n.min_depth()))
    GROUP[n] = plain

RENAME = {
    k: v
    for k, v in (
        p.split(':')
        for p in """lesser panda:red panda|ice bear:polar bear|jewfish:goliath grouper|gypsy moth:spongy moth|old squaw:long-tailed duck|glutton:wolverine|ern:white-tailed eagle|Kamchatkan sea eagle:Steller's sea eagle|Virginia deer:white-tailed deer|African hunting dog:African wild dog|Madagascar cat:ring-tailed lemur|killer whale:orca|Japanese deer:sika deer|wapiti:elk|elk:moose|caribou:reindeer|woodland caribou:reindeer|Blackburn:Blackburnian warbler|agua:cane toad|English sparrow:house sparrow|missel thrush:mistle thrush|finback:fin whale|lesser rorqual:minke whale|white whale:beluga whale|bottle-nosed whale:bottlenose whale|Boston bull:Boston terrier|redbone:redbone coonhound|bluetick:bluetick coonhound|jackass penguin:African penguin|rock hopper:rockhopper penguin|Adelie:Adelie penguin|blindworm:slow worm|Archilochus colubris:ruby-throated hummingbird|Streptopelia turtur:turtle dove|turtledove:turtle dove|Hippodamia convergens:convergent ladybug|Strymon melinus:gray hairstreak|Hermissenda crassicornis:sea slug|Ixodes dammini:deer tick|Euopean hoopoe:hoopoe|seventeen-year locust:periodical cicada|monarch:monarch butterfly|common iguana:green iguana|mountain devil:thorny devil|African grey:African grey parrot|amazon:Amazon parrot|cairn:cairn terrier|Airedale:Airedale terrier|Pembroke:Pembroke corgi|Cardigan:Cardigan corgi|Leonberg:Leonberger|chow:chow chow|Lhasa:Lhasa Apso|basset:basset hound|clumber:clumber spaniel|Doberman:Doberman pinscher|Pekinese:Pekingese|Scotch terrier:Scottish terrier|Eskimo dog:sled dog|malamute:Alaskan malamute|Dandie Dinmont:Dandie Dinmont terrier|sausage dog:dachshund|toy Manchester:toy Manchester terrier|English springer:English springer spaniel|Arabian camel:dromedary camel|gnu:wildebeest|pygmy chimpanzee:bonobo|entellus:gray langur|guereza:colobus|suricate:meerkat|slender-tailed meerkat:meerkat|coypu:nutria|bee eater:bee-eater|goatsucker:nightjar|African crocodile:Nile crocodile|gavial:gharial|water ouzel:dipper|marsh hawk:northern harrier|pigeon hawk:merlin|hobby:hobby falcon|peregrine:peregrine falcon|hoot owl:owl|honker:Canada goose|brant:brant goose|common brant goose:brant goose|blue goose:snow goose|whistling swan:tundra swan|whooper:whooper swan|trumpeter:trumpeter swan|sheldrake:shelduck|redhead:redhead duck|greenwing:green-winged teal|bluewing:blue-winged teal|hamadryad:king cobra|diamondback:diamondback rattlesnake|Western diamondback:western diamondback rattlesnake|green toad:green toad|lapin:rabbit|bunny:rabbit|European rabbit:rabbit|wood rabbit:cottontail rabbit|eastern cottontail:cottontail rabbit|polar hare:Arctic hare|chickeree:Douglas squirrel|polyphemus moth:Polyphemus moth|cecropia:cecropia moth|sulphur butterfly:sulphur butterfly|cinnabar:cinnabar moth|walking stick:stick insect|phasmid:stick insect|diapheromera:stick insect|praying mantis:praying mantis|mantis:praying mantis|dobson:dobsonfly|doodlebug:antlion|collembolan:springtail|horse tick:louse fly|tortoiseshell:tortoiseshell|small white:small white butterfly|large white:large white butterfly|blue:blue butterfly|copper:copper butterfly|American copper:American copper butterfly|peacock:peacock|viceroy:viceroy butterfly|ringlet:ringlet butterfly|comma:comma butterfly|fritillary:fritillary butterfly|hairstreak:hairstreak butterfly|admiral:admiral butterfly|red admiral:red admiral butterfly|white admiral:white admiral butterfly|banded purple:white admiral butterfly|red-spotted purple:red-spotted purple butterfly|purple emperor:purple emperor butterfly|painted beauty:painted lady butterfly|mourning cloak:mourning cloak butterfly|imperial moth:imperial moth|water moccasin:cottonmouth|hedge sparrow:dunnock|white-bellied swallow:tree swallow|Arkansas kingbird:western kingbird|woodhewer:woodcreeper|bank martin:sand martin|cock of the rock:cock-of-the-rock|white-tailed kite:white-tailed kite|dabchick:little grebe|solan:gannet|water turkey:anhinga|snakebird:anhinga|adjutant bird:adjutant stork|marabou:marabou stork|openbill:openbill stork|saddlebill:saddle-billed stork|policeman bird:jabiru|shoebill:shoebill|great white heron:great white egret|American egret:great white egret|Old world white pelican:great white pelican|pachyderm:|manta:manta ray|Atlantic manta:manta ray|dogfish:dogfish shark|mako:mako shark|shortfin mako:mako shark|porbeagle:porbeagle shark|hammerhead:hammerhead shark|sand tiger:sand tiger shark|smoothhound:smoothhound shark|leather carp:carp|bufo:toad|copperhead:copperhead|green snake:green snake|clown anemone fish:clownfish|anemone fish:clownfish|house martin:house martin|New World beaver:beaver|Old World beaver:beaver|peba:nine-banded armadillo|ant bear:giant anteater|ferret:ferret|bassarisk:ringtail|coati:coati|Atlantic bottlenose dolphin:bottlenose dolphin|Pacific bottlenose dolphin:bottlenose dolphin|common raccoon:raccoon|grey fox:gray fox|cavy:guinea pig|glass lizard:glass lizard|American chameleon:green anole|domestic pigeon:pigeon|homing pigeon:pigeon|rock dove:pigeon|marsh harrier:marsh harrier|greenbottle:greenbottle fly|bluebottle:bluebottle fly|drone:honeybee|queen bee:honeybee|worker bee:honeybee|Africanized bee:honeybee|Italian bee:honeybee|black bee:honeybee|wiggler:|common mosquito:mosquito|common wasp:common wasp|Asian longhorned beetle:Asian longhorned beetle|Bengal tiger:tiger|tigress:tiger|lioness:lion|panther:leopard|common lynx:Eurasian lynx|spotted lynx:Iberian lynx|cougar:puma|common zebra:plains zebra|zebu:zebu cow|carabao:water buffalo|Cape buffalo:African buffalo|wisent:European bison|American bison:American bison|peacock:peacock|blue peafowl:peacock|peahen:peahen|robin:robin|calosoma:ground beetle|vedalia:ladybug""".split(
            '|'
        )
    )
}
BYSYN = {
    'elk.n.01': 'moose',
    'wapiti.n.01': 'elk',
    'robin.n.01': 'American robin',
    'robin.n.02': 'European robin',
    'sparrow_hawk.n.01': 'American kestrel',
    'peacock.n.03': 'peacock butterfly',
    'tortoiseshell.n.03': 'tortoiseshell butterfly',
}
# Roles, ages, sexes, colours, trades and other words that don't name a kind of animal, or that are too odd to show.
VAGUE = set(
    """animal|pest|critter|creepy-crawly|peeper|scavenger|beast of burden|draft animal|domestic animal|feeder|hatchling|head|pet|marine animal|male|adult|young|orphan|young mammal|baby|pup|cub|kit|suckling|sire|dam|thoroughbred|carnivore|herbivore|zooplankton|cyprinid|embryo|fetus|blastocyst|gastrula|vertebrate|Amniota|elasmobranch|dickeybird|fledgling|nestling|cock|gamecock|bird of passage|carinate|accentor|Accipitriformes|carancha|eaglet|young bird|owlet|urodele|red eft|eft|crapaud|chelonian|racerunner|agamid|stegosaur|triceratops|tyrannosaur|trilobite|asp|elapid|constrictor|game fowl|brood hen|mother hen|pullet|cockerel|popinjay|poll|quack-quack|cob|pen|gander|female mammal|tusker|livestock|bull|cow|calf|yearling|buck|doe|hen|placental|polyp|actinia|woodborer|spat|brachyuran|decapod crustacean|larid|mew|greyback|pelagic bird|sphenisciform seabird|omnivore|bitch|pooch|cur|lapdog|toy dog|housedog|watchdog|bird dog|water dog|police dog|wirehair|kitty|mouser|alley cat|stray|tom|tabby|tiger cat|predator|prey|big game|quadruped|hexapod|social insect|defoliator|pollinator|dipterous insect|hemipterous insect|bug|true bug|odonate|lepidopterous insect|nymphalid|danaid|lycaenid|tortricid|geometrid|pyralid|instar|nymph|grub|pupa|queen|rabbit ears|roan|foal|filly|colt|male horse|ridgeling|stallion|stud|gelding|mare|broodmare|saddle horse|cavalry horse|hack|cow pony|bucking bronco|bronco|buckskin|dun|grey|plow horse|racehorse|harness horse|workhorse|draft horse|carthorse|farm horse|post horse|coach horse|pacer|trotting horse|chestnut|liver chestnut|bay|sorrel|palomino|pinto|jennet|polo pony|cayuse|hog|boar|sow|ox|bullock|heifer|dogie|beef|longhorn|dairy cattle|Ayrshire|Charolais|Jersey|Devon|Durham|Galloway|Friesian|Guernsey|Hereford|Aberdeen Angus|Santa Gertrudis|Brown Swiss|Brahman|ewe|ram|wether|lambkin|black sheep|longwool|Hampshire|kid|billy|nanny|Angora|stag|hart|hind|fawn|sambar|simian|captive|mate|game fish|food fish|redfish|blackfish|jack|permit|schoolmaster|grunt|snapper|bass|croaker|Old World chat|New World chat|even-toed ungulate|odd-toed ungulate|ungulate|ruminant|invertebrate|scombroid|chaetodon|sassaby|notornis|Blenheim spaniel|percoid fish|gorgonian|Portuguese man-of-war|tortoiseshell|silverback|griffon|working dog|sporting dog|hunting dog|cardinal|admiral|rail|roller|stilt|knot|ruff|sulphur-crested cockatoo""".split(
        '|'
    )
) - {'cardinal', 'stilt', 'ruff', 'sulphur-crested cockatoo', 'admiral', 'rail', 'knot', 'roller'}
KIND = [
    ('mammal.n.01', 'mammal'),
    ('bird.n.01', 'bird'),
    ('reptile.n.01', 'reptile'),
    ('amphibian.n.03', 'amphibian'),
    ('fish.n.01', 'fish'),
    ('insect.n.01', 'insect'),
    ('arachnid.n.01', 'arachnid'),
    ('crustacean.n.01', 'crustacean'),
    ('mollusk.n.01', 'mollusk'),
]
KIND = [(wn.synset(a), b) for a, b in KIND]


def kind(s):
    return next((b for a, b in KIND if a in up(s)), 'animal')


labels = {}  # name -> (kind, members)


def add(n, k, mem):
    labels.setdefault((n, k), set()).update(mem)


for g, p in GROUP.items():
    add(p, kind(g), [j for j, i in enumerate(ANI) if g in UP[i]])
for j, i in enumerate(ANI):
    s = S[i]
    if s in GROUP:
        continue
    w = s.lemma_names()[0].replace('_', ' ')
    if s.name() in BYSYN:
        w = BYSYN[s.name()]
    elif w in VAGUE:
        continue
    else:
        w = RENAME.get(w, w)
    if w:
        add(w.replace('grey', 'gray').replace('Grey', 'Gray'), kind(s), [j])
for k, b in KIND:
    add(b, b, [j for j, i in enumerate(ANI) if k in UP[i]])
LABELS = [(n, k, sorted(m)) for (n, k), m in labels.items()]

if __name__ == '__main__':
    json.dump({'count': len(ANI), 'labels': [[n, k, *j] for n, k, j in LABELS]}, open(sys.argv[1], 'w'), separators=(',', ':'), ensure_ascii=False)
