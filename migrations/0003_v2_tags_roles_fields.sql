-- v2: tag/role metadata, custom columns, manual people, LinkedIn candidates, Organisation cleanup.
CREATE TABLE IF NOT EXISTS tags (name TEXT PRIMARY KEY COLLATE NOCASE, color TEXT NOT NULL DEFAULT 'gray');
CREATE TABLE IF NOT EXISTS roles (name TEXT PRIMARY KEY, color TEXT NOT NULL DEFAULT 'gray', pos INTEGER NOT NULL DEFAULT 0);
-- old import name -> current role name, so re-imports follow renames
CREATE TABLE IF NOT EXISTS role_alias (old TEXT PRIMARY KEY, new TEXT);
CREATE TABLE IF NOT EXISTS fields (id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, options TEXT NOT NULL DEFAULT '[]', pos INTEGER NOT NULL DEFAULT 0);
ALTER TABLE people ADD COLUMN extra TEXT NOT NULL DEFAULT '{}';
ALTER TABLE people ADD COLUMN manual INTEGER NOT NULL DEFAULT 0;
ALTER TABLE people ADD COLUMN edited INTEGER NOT NULL DEFAULT 0;
ALTER TABLE people ADD COLUMN li_candidate TEXT NOT NULL DEFAULT '';

INSERT OR IGNORE INTO roles (name,color,pos) VALUES ('Founders','green',0),('Angels/Investors','yellow',1),('Residency applicants','purple',2),
 ('Event attendees','blue',3),('Waitlist','gray',4),('BITSians','orange',5),('Partners/Orgs','red',6);

-- Organisation = the person's own company. Titles, investor labels and legal forms move to tags.
CREATE TABLE orgfix (old TEXT, neworg TEXT, tag TEXT);
INSERT INTO orgfix VALUES ('Investor','', 'Investor'),('Angel Investor','','Angel Investor'),('Jaybheri-Investor','Jaybheri','Investor'),
 ('Influencer','','Influencer'),('CA','','CA'),('SVP','','SVP'),('ex-JPM','','ex-JPM'),('ex-PWC','','ex-PWC'),
 ('CEO TWorks','T-Works','CEO'),('CEO, AIC @ T Hub','T Hub','CEO'),('CEO, WE Hub','WE Hub','CEO'),('Chairman, iLabs Group','iLabs Group','Chairman'),
 ('Cofounder, Redbus','Redbus','Cofounder'),('Ex CIO T Hub','T Hub','Ex-CIO'),('Founder, THub','T Hub','Founder'),
 ('Private Banker at Motilal Oswal','Motilal Oswal','Private Banker'),
 ('A company / PTY LTD','','Entity: PTY LTD'),('Private limited','','Entity: Pvt Ltd'),('Delaware C Corp','','Entity: Delaware C Corp'),
 ('Texas Limited Liability Company','','Entity: Texas LLC'),('Canadian Federal Corporation','','Entity: Canadian Corp'),('-','',NULL);
UPDATE people SET tags = CASE WHEN COALESCE(tags,'')='' THEN f.tag ELSE tags || ', ' || f.tag END
  FROM orgfix f WHERE people.org = f.old AND f.tag IS NOT NULL;
UPDATE people SET org = f.neworg, edited = 1 FROM orgfix f WHERE people.org = f.old;
INSERT OR IGNORE INTO tags (name,color) SELECT DISTINCT tag, CASE WHEN tag LIKE 'Entity:%' THEN 'gray' WHEN tag LIKE '%nvestor' THEN 'yellow' ELSE 'blue' END FROM orgfix WHERE tag IS NOT NULL;
DROP TABLE orgfix;
