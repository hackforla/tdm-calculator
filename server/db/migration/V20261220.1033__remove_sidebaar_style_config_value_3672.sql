/* 
Clean up obsolete config value
*/
DELETE FROM Config where code = 'SIDEBAR_STYLE';

/*
	Script to insert "standard" test accounts. This is for when developers
	create a seed database in their local environment, so they have these same
	accounts with the same password as the shared development environment,
	if they haven't created them manually.
*/
/*
In the following, the sql 
NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm+admin@hackforla.org')
is a hacky way to verify that it is not the production environment.
*/

IF NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm-dev+admin@hackforla.org')
AND NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm+admin@hackforla.org')
BEGIN
	INSERT INTO Login (firstName, lastName, email, dateCreated, emailConfirmed,
	isAdmin, passwordHash, isSecurityAdmin, archivedAt, isDro)
	VALUES 
	('HfLA','Admin','tdm-dev+admin@hackforla.org',
	'2023-09-21 20:03:46.6700000',1,1,
	'$2b$10$81ud13QgMc6nyGIJefUqYeTEgqol9YJgco.6E23lR3xZ5otDNNND.',
	0, NULL, 0);
END
		 
IF NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm-dev+security@hackforla.org')
AND NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm+admin@hackforla.org')
BEGIN
	INSERT INTO Login (firstName, lastName, email, dateCreated, emailConfirmed,
	isAdmin, passwordHash, isSecurityAdmin, archivedAt, isDro)
	VALUES 
	('HfLA','Security','tdm-dev+security@hackforla.org',
	'2023-09-21 20:06:30.7800000',1,0,
	'$2b$10$/tjCXZzfQG4pcTNHgDMbJ.a1yPL1PI68dGlgoeqJ50wR47/rrNgF2',
	1, NULL, 0)
END

IF NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm-dev+user@hackforla.org')
AND NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm+admin@hackforla.org')
BEGIN
	INSERT INTO Login (firstName, lastName, email, dateCreated, emailConfirmed,
	isAdmin, passwordHash, isSecurityAdmin, archivedAt, isDro)
	VALUES 
	('HfLA','User','tdm-dev+user@hackforla.org',
	'2023-10-03 21:53:56.9100000',1,0,
	'$2b$10$kCLVeZP5GOZ3Hf96wcoToeR8btTCeWMi01M0ejrIpsix3dNzRWskK',
	0, NULL, 0)
END

IF NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm-dev+user2@hackforla.org')
AND NOT EXISTS (SELECT * FROM Login WHERE email= 'tdm+admin@hackforla.org')
BEGIN
	INSERT INTO Login (firstName, lastName, email, dateCreated, emailConfirmed,
	isAdmin, passwordHash, isSecurityAdmin, archivedAt, isDro)
	VALUES 
	('HfLA','User Two','tdm-dev+user2@hackforla.org',
	'2025-03-15 00:56:02.1300000',1,1,
	'$2b$10$ZG9qBmKVPoJLaaUoQlNEDOxU9kRReSLdQ2YkNX7Vddg5E1OCYASBS',
	0, NULL, 0)
END



