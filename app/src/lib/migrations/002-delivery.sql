-- The customer says when it has to be there. Empty means: with the next round.
ALTER TABLE orders ADD COLUMN deliver_on TEXT CHECK (deliver_on IS date(deliver_on));
