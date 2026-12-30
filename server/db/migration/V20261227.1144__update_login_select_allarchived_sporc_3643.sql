
CREATE OR ALTER  PROCEDURE [dbo].[Login_SelectAllArchived]
AS
BEGIN

    SELECT 
        w.id, 
        w.firstName, 
        w.lastName, 
        w.email, 
        w.dateCreated,
		w.emailConfirmed, 
        w.isAdmin, 
        w.isSecurityAdmin, 
        w.archivedAt,
		w.isDro, 
        ISNULL(p.numberOfProjects, 0) as numberOfProjects,
		ISNULL(s.numberOfSubmissions, 0) as numberOfSubmissions,
        (SELECT MAX(loginDatetime)
        FROM LoginHistory lh
        WHERE w.id = lh.loginId) AS lastLoginDate
    FROM login w
    LEFT JOIN (
        SELECT loginId, COUNT(*) AS numberOfProjects
        FROM Project
        GROUP BY loginId
    ) p ON w.id = p.loginId
	LEFT JOIN (
        SELECT loginId, COUNT(*) AS numberOfSubmissions
        FROM Project
		WHERE dateSubmitted IS NOT NULL
        GROUP BY loginId
    ) s ON w.id = s.loginId
    WHERE w.archivedAt IS NOT NULL
    ORDER BY w.lastName, w.firstName, w.dateCreated

END
GO


