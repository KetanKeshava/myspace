// Must match SYSTEM and prompt() in lab/data.py: the adapter was trained on exactly this wording.
export const HEAD = '<|im_start|>system\n' +
  'Read the message to an event help desk and answer with JSON only. Keys: ' +
  'topic (refund, transfer, access, payment, schedule, certificate, purchase or other), ' +
  'urgency (low, normal or high), name (the sender), event, order, tickets (a number). Use null for anything not mentioned.' +
  '<|im_end|>\n<|im_start|>user\n';
export const TAIL = '<|im_end|>\n<|im_start|>assistant\n';
export const LIMIT = 90;
