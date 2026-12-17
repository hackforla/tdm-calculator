-- Add invoiceNumber to Project (and ProjectLog for submission history).
-- Existing rows are left NULL; admins enter the value from the Manage Submissions page.
ALTER TABLE [dbo].[Project]
ADD [invoiceNumber] VARCHAR(50) NULL;
GO

ALTER TABLE [dbo].[ProjectLog]
ADD [invoiceNumber] VARCHAR(50) NULL;
GO

CREATE OR ALTER PROC [dbo].[ProjectSubmission_SelectAdmin]
   @loginId int = null, -- loginId of Admin user
   @projectId int = null -- optional, null returns all
AS
BEGIN
/*
	This is used to populate the Manage Submissions Admin page,
	which allows an admin to view and process submitted snapshots.
*/

    SELECT
        p.id
		, p.name
		, p.projectName
		, p.address
		, p.projectLevel
		, p.dateSubmitted
		, p.dateStatus
		, p.loginIdStatus
		, ls.firstName as statuserFirstName
		, ls.lastName as statuserLastName
		, p.droId
		, d.name as droName
		, p.loginIdAssigned
		, la.firstName as assigneeFirstName
		, la.lastName as assigneeLastName
		, p.dateAssigned
		, p.invoiceStatusId
		, i.name as invoiceStatusName
		, p.invoiceNumber
		, p.dateInvoicePaid
		, p.onHold
		, p.approvalStatusId
		, a.name as approvalStatusName
		, p.dateCoO
		, p.dateTrashed
		, p.dateSnapshotted
		, p.adminNotes
		, p.dateModifiedAdmin
		, p.loginId
		, author.firstName as authorFirstName
		, author.lastName as authorLastName
		, author.email as authorEmail
		, p.calculationId
		, p.targetPoints
		, p.earnedPoints
		, p.formInputs
    FROM Project p
		JOIN Login author ON p.loginId = author.id
		LEFT JOIN Login ls ON p.loginIdStatus = ls.id
		LEFT JOIN Login la ON p.loginIdAssigned = la.id
		LEFT JOIN Dro d on p.droId = d.id
		LEFT JOIN InvoiceStatus i on p.invoiceStatusId = i.id
		LEFT JOIN ApprovalStatus a on p.approvalStatusId = a.id
    WHERE p.dateSubmitted IS NOT NULL -- IS a Submission
		AND p.dateTrashed IS NULL -- IS NOT deleted
		AND EXISTS (SELECT 1 FROM Login WHERE id = @loginId AND isAdmin = 1)
		AND (@projectId IS NULL OR p.id = @projectId)
END
GO

CREATE OR ALTER PROC [dbo].[ProjectSubmission_Update]
@projectId int,
@loginId int, -- loginId of Admin user making change
@droId int,
@adminNotes nvarchar(max),
@dateModifiedAdmin datetime2(7),
@loginIdAssigned int,
@dateAssigned datetime2(7),
@invoiceStatusId int,
@dateInvoicePaid datetime2(7),
@onHold bit,
@approvalStatusId int,
@dateCoO datetime2(7),
@invoiceNumber varchar(50) = NULL
AS
BEGIN
/*
	This is used to update the status of submitted snapshots by
	an admin.
*/
DECLARE @adminNotesUnchanged INT
DECLARE @dateModifiedAdminNew datetime2(7)

	-- Determine whether adminNotes are being changed
	SELECT @adminNotesUnchanged = COUNT(*) FROM Project
		WHERE id = @projectId AND adminNotes = @adminNotes
	SELECT @dateModifiedAdminNew = CASE
		WHEN @adminNotesUnchanged = 1
		THEN @dateModifiedAdmin
		ELSE getutcdate() END

	INSERT INTO ProjectLog
        (projectId
        ,droId
        ,adminNotes
        ,dateModifiedAdmin
        ,loginIdAssigned
        ,dateAssigned
        ,invoiceStatusId
        ,invoiceNumber
        ,dateInvoicePaid
        ,onHold
        ,approvalStatusId
        ,dateCoO
        ,dateStatus
        ,loginIdStatus)
	SELECT id
        ,droId
        ,adminNotes
        ,dateModifiedAdmin
        ,loginIdAssigned
        ,dateAssigned
        ,invoiceStatusId
        ,invoiceNumber
        ,dateInvoicePaid
        ,onHold
        ,approvalStatusId
        ,dateCoO
        ,dateStatus
        ,loginIdStatus
	FROM Project
	WHERE id = @projectId

    UPDATE Project SET
		dateStatus = getutcdate()
		, loginIdStatus = @loginId
		, droId = @droId
		, loginIdAssigned = @loginIdAssigned
		, dateAssigned = @dateAssigned
		, invoiceStatusId = @invoiceStatusId
		, invoiceNumber = @invoiceNumber
		, dateInvoicePaid = @dateInvoicePaid
		, onHold = @onHold
		, approvalStatusId  = @approvalStatusId
		, dateCoO  = @dateCoO
		, adminNotes = @adminNotes
		, dateModifiedAdmin = @dateModifiedAdminNew
    WHERE id = @projectId

END
GO

CREATE OR ALTER PROC [dbo].[ProjectLog_SelectByProjectId]
   @projectId int,
   @loginId int
AS
BEGIN
DECLARE @MaxInt INT = 2147483647;

	SELECT
		pl.id as id
		, pl.projectId
		, pl.droId
		, d.name as droName
		, pl.adminNotes
		, pl.dateModifiedAdmin
		, pl.loginIdAssigned
		, la.firstName as assignedFirstName
		, la.lastName as assignedLastName
		, pl.dateAssigned
		, pl.invoiceStatusId
		, istat.name as invoiceStatusName
		, pl.invoiceNumber
		, pl.dateInvoicePaid
		, pl.onHold
		, pl.approvalStatusId
		, astat.name as approvalStatusName
		, pl.dateCoO
		, pl.dateStatus
		, pl.loginIdStatus
		, ls.firstName as statusFirstName
		, ls.LastName as statusLastName
  FROM ProjectLog pl
  LEFT JOIN Login ls ON pl.loginIdStatus = ls.id
  LEFT JOIN Login la ON pl.loginIdAssigned = la.id
  LEFT JOIN Dro d ON pl.droId = d.id
  LEFT JOIN ApprovalStatus astat on pl.approvalStatusId = astat.id
  LEFT Join InvoiceStatus istat on pl.invoiceStatusId = istat.id
  WHERE pl.projectId = @projectId
	AND EXISTS (SELECT 1 FROM Login l WHERE l.id = @loginId and l.isAdmin = 1)
	/* Want to also include current project values */
  UNION
  	SELECT
		@MaxInt as id
		, p.id as projectId
		, p.droId
		, d.name as droName
		, p.adminNotes
		, p.dateModifiedAdmin
		, p.loginIdAssigned
		, la.firstName as assignedFirstName
		, la.lastName as assignedLastName
		, p.dateAssigned
		, p.invoiceStatusId
		, istat.name as invoiceStatusName
		, p.invoiceNumber
		, p.dateInvoicePaid
		, p.onHold
		, p.approvalStatusId
		, astat.name as approvalStatusName
		, p.dateCoO
		, p.dateStatus
		, p.loginIdStatus
		, ls.firstName as statusFirstName
		, ls.LastName as statusLastName
  FROM Project p
  LEFT JOIN Login ls ON p.loginIdStatus = ls.id
  LEFT JOIN Login la ON p.loginIdAssigned = la.id
  LEFT JOIN Dro d ON p.droId = d.id
  LEFT JOIN ApprovalStatus astat on p.approvalStatusId = astat.id
  LEFT Join InvoiceStatus istat on p.invoiceStatusId = istat.id
  WHERE p.id = @projectId
	AND EXISTS (SELECT 1 FROM Login l WHERE l.id = @loginId and l.isAdmin = 1)
  ORDER BY id DESC

END
GO
