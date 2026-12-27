"""Synthetic help-desk messages with their structured answers."""
import json, random

SYSTEM = ("Read the message to an event help desk and answer with JSON only. Keys: "
          "topic (refund, transfer, access, payment, schedule, certificate, purchase or other), "
          "urgency (low, normal or high), name (the sender), event, order, tickets (a number). Use null for anything not mentioned.")

def prompt(message):
    return f"<|im_start|>system\n{SYSTEM}<|im_end|>\n<|im_start|>user\n{message}<|im_end|>\n<|im_start|>assistant\n"

FIRST = """Aarav Abigail Adaeze Ahmed Aiko Alejandra Alex Amara Amir Ana Andrei Anika Anthony Arjun Aria Astrid Ayesha Bao Beatriz Benjamin Bilal Bianca Brandon Bruno Caleb Camila Carlos Caroline Chidi Chloe Cristina Darius David Deepa Dmitri Diana Eduardo Elena Eli Elif Emeka Emily Erik Esther Ethan Farah Felix Fiona Francesca Gabriel George Grace Gustavo Hamza Harper Haruto Helen Hugo Ibrahim Imani Irene Isaac Isabel Jack Jada James Jasmine Javier Jin Joanna John Jorge Julia Kai Karan Katarina Kavya Kenji Khalid Kofi Laila Lars Laura Layla Liam Lin Lola Louis Lucas Luna Magnus Maria Marta Mateo Maya Mehmet Mia Miguel Min Mohammed Nadia Naomi Natalie Nia Nicolas Nina Noah Nora Obi Olga Oscar Pablo Patrick Paula Pedro Peter Rachel Rahul Raj Rania Renee Ricardo Robert Rohan Ruth Ryan Sana Sanjay Sara Sean Selma Shreya Simon Sophie Stefan Sunita Susan Tara Teresa Theo Tomas Uma Valentina Vera Victor Vikram Wanjiru Xavier Yara Yasmin Youssef Zain Zoe Zuri""".split()
LAST = """Abbott Adeleke Agarwal Ahmadi Ali Andersen Baker Banerjee Barbosa Bauer Becker Bennett Bianchi Brooks Campbell Castro Chowdhury Cohen Cooper Costa Cruz Das Davies Demir Diaz Dubois Eriksson Evans Farouk Fernandez Fischer Flores Foster Garcia Gomez Gonzalez Green Gupta Haddad Hall Hansen Harris Hassan Hernandez Hoffman Huang Hughes Ito Ivanov Jackson Jensen Johnson Jones Joshi Kapoor Khan Kim Kowalski Kumar Lambert Larsen Lee Levy Lewis Li Lopez Mahmoud Martinez Mehta Meyer Mitchell Moore Morales Moreau Morgan Müller Murphy Nair Nakamura Ncube Nelson Novak O'Brien O'Connor Obi Olsen Ortiz Osei Park Parker Patel Pereira Perez Petrov Phillips Popov Price Rahman Ramirez Reddy Reyes Richardson Rivera Rossi Roy Russo Sanchez Santos Sato Schmidt Shah Sharma Silva Singh Smith Suzuki Takahashi Taylor Thompson Torres Turner Usman Vargas Verma Wagner Walker Wang Watanabe Weber White Wilson Wong Wright Yadav Yang Yilmaz Young Zhang Zhao Zimmerman""".split()
PLACE = "Boston Harbor Riverbend Downtown Coastal Northern City Highland Bayside Metro Valley Campus Capital Lakeview Austin Seattle Brooklyn Chicago Dublin Toronto Oakwood Union Regional National Pacific Atlantic Eastside Old Town".split()
THEME = ["Jazz", "Blues", "Robotics", "Data Science", "Photography", "Wine", "Startup", "Machine Learning", "Ceramics", "Poetry", "Coding", "Baking", "Marketing", "Book", "Beer", "Film", "Street Food", "Cybersecurity", "Game Design", "Theater", "Biology", "Physics", "Fashion", "Yoga", "Running", "Cycling", "Gardening", "Opera", "Folk Music", "Hip Hop", "Product Management", "Nursing", "Architecture", "Finance", "Gaming", "Anime", "Comic", "Art", "Craft", "Tech", "Cheese", "Coffee", "Dance", "Public Speaking", "Woodworking", "Sketching", "Blockchain", "Robot", "Space", "History", "Education", "Mental Health", "Climbing", "Pasta", "Pickleball", "Improv", "Rust", "Python", "Kubernetes", "Sustainability"]
KIND = ["Festival", "Conference", "Workshop", "Summit", "Meetup", "Night", "Fair", "Hackathon", "Expo", "Symposium", "Bootcamp", "Showcase", "Masterclass", "Gala", "Week", "Weekend", "Course", "Class", "Party", "Day", "Marathon", "Forum", "Social", "Tour", "Concert", "Retreat", "Evening", "Convention", "Awards", "Seminar", "Camp", "Open Day"]
ODD = ["Nights of", "Intro to", "Women in", "Future of", "Advanced", "A Taste of", "The Great", "Beginner", "Celebrating", "All About", "Hands-on", "Friends of"]
TAIL = ["Live", "2026", "2027", "on Ice", "in the City", "by the Sea", "After Hours", "for Beginners", "Under the Lights", "at the Pier", "101", "Unplugged", "in the Garden", "for Kids", "Reloaded"]

def an_event(r):
    k = r.random()
    if k < .4: return f"{r.choice(THEME)} {r.choice(KIND)}"
    if k < .6: return f"{r.choice(PLACE)} {r.choice(THEME)} {r.choice(KIND)}"
    if k < .75: return f"{r.choice(ODD)} {r.choice(THEME)}"
    if k < .9: return f"{r.choice(THEME)} {r.choice(TAIL)}"
    return f"{r.choice(THEME)} & {r.choice(THEME)} {r.choice(KIND)}"

def an_order(r):
    d = "".join(r.choice("0123456789") for _ in range(r.choice([4, 5, 5, 5, 6])))
    return r.choice(["", "", "", "TD-", "TD-", r.choice("ABCDEFGHJK") + "-"]) + d

# {e} is the event. {n} is a ticket count. A tuple means the wording itself sets the urgency.
ASK = {
 "refund": ["I can't make it to {e} anymore and would like a refund.", "Can I get my money back for {e}?", "I need to cancel my booking for {e}. How do refunds work?", "Please refund {n} tickets for {e}.", "I'm no longer able to attend {e}, please cancel and refund me.", "We have {n} tickets to {e} but our plans changed. Can we have a refund?", "I fell ill and will miss {e}. Is a refund possible?", "The artist I wanted to see at {e} cancelled, so I want my money returned.", "How do I return {n} tickets for {e}?", "I booked {e} for the wrong date. Could you reverse the charge and cancel it?", "work is sending me abroad during {e} so i want to cancel and get refunded", "I'd like to cancel my order.", "Could you refund my order? I won't be going.", "I ordered {n} tickets by accident, please refund the extra one.", "You postponed {e} and I can't do the new date. Refund please."],
 "transfer": ["Can I transfer my ticket for {e} to a friend?", "I need to change the name on my {e} ticket.", "I'd like to give my {n} tickets for {e} to someone else. How do I do that?", "My cousin will go to {e} in my place. Can you switch the ticket over?", "Please reassign my {e} pass to my teammate.", "How do I put a different attendee on my booking for {e}?", "someone else is using my ticket for {e}, can you update the attendee name", "I sold my {e} ticket to a classmate and need to hand it over.", "Can the ticket be moved into another person's name?", "My manager can't go to {e} so I'm going instead. Can you change the booking?", "I want to transfer {n} passes to a colleague.", "One of our {n} attendees for {e} was replaced. Can we swap the name?"],
 "access": ["I can't open my ticket for {e}.", "I never received my ticket for {e} by email.", "The QR code for {e} isn't scanning.", "I can't log in to my account to see my {e} ticket.", "The app won't show my pass for {e}.", "My ticket for {e} has disappeared from the app.", "I deleted the email with my {n} tickets to {e}. Can you resend it?", "the password reset doesnt work and i need my ticket for {e}", "The download link for my ticket gives an error.", "My confirmation for {e} went missing, where can I find my ticket?", "The barcode is blurry and the staff can't read it.", "Only one of my {n} tickets for {e} shows up in the app.", ("I'm at the entrance of {e} and my code won't scan!", "high"), ("They are refusing my ticket at the door of {e}.", "high"), ("I'm in the queue for {e} and my ticket won't load.", "high")],
 "payment": ["I was charged two times for {e}.", "My payment for {e} failed but the money left my account.", "Can you send me an invoice for {e}?", "I need a receipt for my {e} booking.", "The checkout rejects my credit card for {e}.", "You billed me for more than the {n} tickets I bought for {e}.", "My discount code didn't apply when I paid for {e}.", "Why is there an extra fee on my order?", "there is a charge on my bank statement i dont recognise", "Can I pay for {e} by bank transfer?", "Can I pay in installments for {e}?", "I paid for {n} tickets but got charged the wrong amount.", "Please add our company tax number to the invoice for {e}.", "Payment went through but I got an error page.", "PayPal says pending for my {e} order. Did it go through?"],
 "schedule": ["What time does {e} start?", "Where is {e} being held?", "Is there a program for {e}?", "When does {e} finish?", "Is parking available at {e}?", "Has the date of {e} changed?", "Which room is the first session of {e} in?", "Is {e} still happening if the weather is bad?", "Is there step-free access at {e}?", "What should I wear to {e}?", "what days is {e} on", "Can I arrive late to {e}?", "Will there be food at {e}?", "Is there an age limit for {e}?", "How do I get to {e} by public transport?", "What should I bring to {e}?", "The website and the email show different start times for {e}. Which is correct?"],
 "certificate": ["I haven't received my certificate for {e}.", "How do I download my certificate from {e}?", "My name is misspelled on the certificate for {e}.", "I attended {e} and need proof of attendance.", "Can you resend my certificate for {e}?", "When will certificates for {e} be sent?", "The certificate for {e} shows the wrong date.", "my school needs the certificate from {e}, where do i get it", "I completed {e} but the certificate page is blank.", "Do you give certificates of completion for {e}?", "Could you email me the attendance letter for {e}?", "I need {n} certificates for my team from {e}."],
 "purchase": ["Are there still tickets for {e}?", "I'd like to buy {n} tickets for {e}.", "Is there a group discount for {n} people at {e}?", "Can I book {n} places at {e}?", "Is {e} sold out?", "Is there a waitlist for {e}?", "How much are tickets to {e}?", "Do students get a discount for {e}?", "we want to come to {e}, there are {n} of us, how do we book", "Can I add {n} more tickets to my order for {e}?", "When do tickets for {e} go on sale?", "Do you sell VIP passes for {e}?", "Can I buy a ticket at the door for {e}?", "Could you hold {n} seats for us at {e}?", "Is there an early bird price for {e}?"],
 "other": ["I'd like to volunteer at {e}.", "We are interested in sponsoring {e}.", "I lost my jacket at {e}. Has anyone found it?", "I would like to give some feedback about {e}.", "Can I be a speaker at {e}?", "Please remove me from your mailing list.", "Are you hiring?", "I'm a journalist and would like to cover {e}.", "Can I set up a stall at {e}?", "How do I host my own event with you?", "My badge for {e} has the wrong job title.", "The badge printed for {e} has a typo in my name.", "I want to report rude behavior from staff at {e}.", "Could you delete my account?", "We'd like to partner with you.", "left my umbrella at {e}, do you have a lost and found", "Can I film at {e} for my channel?"],
}
HIGH = ["It starts tonight!", "It's tomorrow.", "The event is today.", "Please help right away.", "This is urgent.", "I need this sorted today.", "It begins in an hour!", "ASAP please.", "doors open in {m} minutes!!", "Please reply as soon as possible, I need it by tonight.", "We leave first thing tomorrow.", "I need an answer immediately.", "This can't wait."]
LOW = ["No rush.", "Whenever you have time.", "It's not urgent.", "No hurry on this.", "Take your time.", "Just curious.", "Not a big deal, just asking.", "There's no hurry at all.", "Reply when it suits you.", "Any time in the next few weeks is fine."]
CALM = ["It's next month.", "I'm really looking forward to it.", "I tried the website but couldn't find an answer.", "My friend recommended you.", "I've been a member for years.", "It was a gift from my sister.", "I live a few hours away.", "I already checked my spam folder.", "This is my first time using your site.", "Let me know what you need from me.", "I used the same card as last time.", "It's on a Saturday, I think.", "My partner is coming too.", "I booked it last week.", "I'm sure it's a simple fix."]
HELLO = ["Hi,", "Hello,", "Hey,", "Hi there,", "Good morning,", "Good afternoon,", "Hello team,", "Dear support,", "hi", "hey", "To whom it may concern,", "Hi!", "Hello!"]
BYE = ["Thanks, {p}", "Thank you, {p}", "Best, {p}", "Regards, {p}", "Best regards, {p}", "- {p}", "{p}", "Cheers, {p}", "Many thanks, {p}", "Sincerely, {p}", "Kind regards,\n{p}", "thx {p}", "/{p}"]
IAM = ["My name is {p}.", "I'm {p}.", "This is {p}.", "It's {p} here.", "Name: {p}.", "The booking is under {p}.", "{p} here."]
ORDER = ["Order {o}.", "My order number is {o}.", "Order number: {o}", "order {o}", "The order is {o}.", "It's order #{o}.", "Reference {o}.", "Booking {o}.", "(order {o})", "Order ID {o}."]
PRE = ["", "", "", "", "I have a question. ", "Quick one: ", "Sorry to bother you. ", "I hope you're well. ", "Can you help? "]
WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split()

def sample(r):
    topic = r.choice(list(ASK))
    ask = r.choice(ASK[topic])
    urgency = "normal"
    if isinstance(ask, tuple): ask, urgency = ask
    elif (k := r.random()) < .25: urgency = "high"
    elif k < .43: urgency = "low"
    event = an_event(r) if "{e}" in ask and r.random() < .86 else None
    if "{e}" in ask and not event: ask = ask.replace("{e}", r.choice(["the event", "your event", "the event I booked", "it"]))
    tickets = r.choice([2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 40]) if "{n}" in ask else None
    name = (r.choice(FIRST) + (f" {r.choice(LAST)}" if r.random() < .55 else "")) if r.random() < .66 else None
    if name and r.random() < .05: name = r.choice(["Mr. ", "Ms. ", "Dr. ", "Mrs. "]) + r.choice(LAST)
    order = an_order(r) if r.random() < .42 and topic not in ("schedule", "other") else None
    if name and r.random() < .1: name = name.lower()

    count = WORDS[tickets] if tickets and tickets <= 12 and r.random() < .4 else tickets
    shown = event.lower() if event and r.random() < .1 else event
    said = r.choice(["", "", "the "]) + shown if event else ""
    core = ask.replace("{e}", said).replace("{n}", str(count))
    event = shown

    middle = [core]
    if order: middle.insert(r.choice([0, 1, 1, 1]), r.choice(ORDER).format(o=order))
    if urgency == "high" and not isinstance(ask, tuple) and not any(w in core for w in ("entrance", "at the door of", "in the queue")):
        middle.insert(r.choice([0, len(middle), len(middle)]), r.choice(HIGH).format(m=r.choice([10, 15, 30, 45])))
    if urgency == "low": middle.insert(r.choice([0, len(middle), len(middle)]), r.choice(LOW))
    if r.random() < .3: middle.insert(r.randrange(len(middle) + 1), r.choice(CALM))
    end = ""
    if name:
        if r.random() < .3: middle.insert(r.choice([0, len(middle)]), r.choice(IAM).format(p=name))
        else: end = r.choice(BYE).format(p=name)
    text = " ".join(x for x in [r.choice(HELLO) if r.random() < .5 else "", r.choice(PRE) + " ".join(middle), end] if x)
    k = r.random()
    keep = [x for x in (name, event, order) if x]
    if k < .12 and all(x == x.lower() for x in keep): text = text.lower()
    elif k < .2: text = text.replace(",", "").replace("'", "") if not any(c in x for x in keep for c in ",'") else text
    elif k < .24: text = text.replace(".", "!") if not any("." in x for x in keep) else text
    elif k < .30: text = text.replace(". ", " ") if not any("." in x for x in keep) else text
    elif k < .34 and not keep: text = text.upper()
    if r.random() < .12:  # a typo outside the fields that must be copied
        words = text.split(" "); i = r.randrange(len(words)); w = words[i]
        if len(w) > 4 and w.isalpha() and not any(w in x for x in keep) and not (count and w == str(count)):
            j = r.randrange(1, len(w) - 2); words[i] = w[:j] + w[j + 1] + w[j] + w[j + 2:]; text = " ".join(words)
    answer = dict(topic=topic, urgency=urgency, name=name, event=event, order=order, tickets=tickets)
    for x in keep: assert x in text, (x, text)
    return text, answer

def target(answer): return json.dumps(answer, ensure_ascii=False)

if __name__ == "__main__":
    r = random.Random(1)
    for _ in range(12): print(*sample(r), sep="\n   ")
