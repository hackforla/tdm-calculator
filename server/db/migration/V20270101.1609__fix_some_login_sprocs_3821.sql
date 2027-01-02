

DROP  PROC IF EXISTS DeleteUserAndProjects
go 

DROP  PROC IF EXISTS ArchiveUserAndProjects
go 

DROP  PROC IF EXISTS UnarchiveUserAndProjects
go 

CREATE OR ALTER  PROCEDURE Login_Archive
    @id INT
AS
BEGIN
    -- Set archivedAt for the user
    UPDATE Login
    SET archivedAt = GETDATE()
    WHERE id = @id;

    -- Set archivedAt for the user's projects
    UPDATE Project
    SET archivedAt = GETDATE()
    WHERE loginId = @id;
END;
GO

CREATE OR ALTER  PROCEDURE Login_Unarchive
    @id INT
AS
BEGIN
    -- Sets archivedAt for the user to NULL; thus, unarchiving and restoring
    UPDATE Login
    SET archivedAt = NULL
    WHERE id = @id;

    -- Set archivedAt for the user's projects to NULL; thus, unarchiving and restoring
    UPDATE Project
    SET archivedAt = NULL
    WHERE loginId = @id;
END;
GO

CREATE OR ALTER  PROCEDURE Login_Delete
    @id INT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM Project
        WHERE loginId = @id
            AND dateSubmitted IS NOT NULL
            AND dateTrashed IS NULL
    )
    BEGIN 
        RAISERROR('Cannot delete account with submissions. Account has projects that have been submitted.', 16, 1);
        RETURN;
    END;

    BEGIN TRY
        BEGIN TRANSACTION;

		DELETE FROM FeedbackProjects WHERE FeedbackProjects.projectId IN (
			SELECT projectId from Project WHERE loginId = @id
		)
		DELETE FROM ProjectHidden WHERE loginId = @id;
        DELETE FROM Project WHERE loginId = @id
		/* Remove FK to account from ProjectLog, since there will be no account to reference */
		UPDATE ProjectLog SET loginIdAssigned = NULL WHERE loginIdAssigned = @id
        DELETE FROM LoginHistory WHERE loginId = @id;
        DELETE FROM LoginEmailChangeHistory WHERE userId = @id;

        -- Delete the parent user record
        DELETE FROM Login WHERE id = @id;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH;
END;
GO


