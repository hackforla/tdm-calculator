const request = require("supertest");
const smtpMail = require("../app/services/smtp.service");

const {
  setupServer,
  teardownServer
} = require("../_jest-setup_/utils/server-setup");
const {
  sendVerifyUpdateConfirmation
} = require("../app/services/email.service");
const {
  sendRegistrationConfirmation
} = require("../app/services/email.service");
const {
  sendResetPasswordConfirmation
} = require("../app/services/email.service");
const {
  sendPermissionUpgradeNotification
} = require("../app/services/email.service");
const {
  sendSnapshotSubmissionToDRO
} = require("../app/services/email.service");

const { sendFeedback } = require("../app/services/email.service");

let server;
let originalSmtpSend;

beforeAll(async () => {
  server = await setupServer();

  originalSmtpSend = smtpMail.send; // save original state
  smtpMail.send = jest.fn(async () => ({ statusCode: 202 })); // mocks smtpMail.send
});

beforeEach(() => {
  smtpMail.send.mockClear(); // Clear mock calls before each test
});

afterAll(async () => {
  await teardownServer();
  smtpMail.send = originalSmtpSend; // restore state
});

// POST /email endpoint SUCCESS
describe("POST /emails endpoint with proper body", () => {
  let adminToken; // jwt for security admin - for protected endpoints

  beforeAll(async () => {
    // login as security admin
    const adminTokenResponse = await request(server)
      .post("/api/accounts/login")
      .send({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD
      });
    adminToken = adminTokenResponse.body.token;
  });

  afterAll(async () => {
    // cleanup state
    adminToken = undefined;
  });

  it("should successfully send an email and return a 200 status", async () => {
    const emailData = {
      to: "user@example.com",
      subject: "Test Subject",
      text: "This is a test email",
      html: "<p>This is a test email</p>"
    };

    const response = await request(server)
      .post("/api/emails")
      .send(emailData)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toEqual(202);
  });
});

describe("email API unit tests", () => {
  // sendVerifyUpdateConfirmation
  it("should call smtpMail.send with the correct parameters for sendVerifyUpdateConfirmation ", async () => {
    const email = "user@example.com";
    const token = "dummyToken";
    const expectedHtml = `<p>Hello, your account has been updated.</p>
              <p>If you did not update your account please notify <a href = "mailto: ladot@lacity.org">ladot@lacity.org</a>.</p>
              <p><a href="${process.env.CLIENT_URL}/confirm/${token}">Verify Account Updates</a></p>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`;

    await sendVerifyUpdateConfirmation(email, token);

    expect(smtpMail.send).toHaveBeenCalledWith({
      to: email,
      subject: "Verify Your Account Updates",
      text: "Verify Your Account Updates",
      html: expectedHtml
    });
  });

  // sendRegistrationConfirmation
  it("sendRegistrationConfirmation", async () => {
    const email = "user@example.com";
    const token = "dummyToken";
    const expectedHtml = `<p>Hello, please click the following link to verify your account.</p>
              <p><a href="${process.env.CLIENT_URL}/confirm/${token}">Verify Me</a></p>
              <p>If you did not create a new account or update your account please notify <a href = "mailto: ladot@lacity.org">ladot@lacity.org</a>.</p>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`;

    await sendRegistrationConfirmation(email, token);

    expect(smtpMail.send).toHaveBeenCalledWith({
      to: email,
      subject: "Verify Your Account",
      text: "Verify your account",
      html: expectedHtml
    });
  });

  // sendResetPasswordConfirmation
  it("sendResetPasswordConfirmation", async () => {
    const email = "user@example.com";
    const token = "dummyToken";
    const expectedHtml = `<p>Hello, please click the following link to reset your password for TDM Calculator.</p>
              <br>
              <p><a href="${process.env.CLIENT_URL}/resetPassword/${token}">Reset Password</a></p>
              <br>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`;

    await sendResetPasswordConfirmation(email, token);

    expect(smtpMail.send).toHaveBeenCalledWith({
      to: email,
      subject: "Confirm Password Reset for TDM Calculator",
      text: "Confirm Password Reset for TDM Calculator",
      html: expectedHtml
    });
  });

  it("sendPermissionUpgradeNotification", async () => {
    const account = {
      firstName: "Alex",
      lastName: "Johnson",
      email: "alex@example.com"
    };
    const upgradedRoles = ["Admin", "Security Admin"];
    const updatedBy = { email: "security-admin@example.com" };

    await sendPermissionUpgradeNotification(account, upgradedRoles, updatedBy);

    expect(smtpMail.send).toHaveBeenCalledWith({
      to: process.env.EMAIL_PUBLIC_COMMENT_LA_CITY,
      subject: "TDM account permissions upgraded: alex@example.com",
      text: expect.stringContaining(
        "Permissions granted: Admin, Security Admin"
      ),
      html: expect.stringContaining(
        "<strong>Permissions granted:</strong> Admin, Security Admin"
      )
    });
  });

  // sendSnapshotSubmissionToDRO
  describe("sendSnapshotSubmissionToDRO", () => {
    it.each([
      {
        droId: 1,
        droEmail: process.env.DRO_CENTRAL_EMAIL,
        droName: "Metro Development Review Office"
      },
      {
        droId: 2,
        droEmail: process.env.DRO_VALLEY_EMAIL,
        droName: "Valley Development Review Office"
      },
      {
        droId: 3,
        droEmail: process.env.DRO_WESTSIDE_EMAIL,
        droName: "West Los Angeles Development Review Office"
      }
    ])(
      "should call smtpMail.send with correct parameters for droId $droId",
      async ({ droId, droEmail, droName }) => {
        const projectId = 123;
        const expectedHtml = `<p>Sample Email For Snapshot Submittal Notification</p>
              <br>
              <p>Hello, there's a new snapshot submission. Please click the following link to view the snapshot
              <br>
              <p><a href="${process.env.CLIENT_URL}/calculation/5/${projectId}">Visit Application Snapshot</a></p>
              <br>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`;

        await sendSnapshotSubmissionToDRO(projectId, droId);

        expect(smtpMail.send).toHaveBeenCalledWith({
          to: droEmail,
          subject: `New Snapshot Submission for DRO: ${droName}`,
          text: `New Snapshot Submission for DRO: ${droName}`,
          html: expectedHtml
        });
      }
    );
  });
  // sendFeedback
  describe("sendFeedback", () => {
    it("should call smtpMail.send with the correct parameters for sendFeedback", async () => {
      const loginId = null;
      const feedback = {
        subject: "General Feedback Subject",
        comment: "This is a test comment",
        forwardToWebTeam: true,
        email: "user@example.com",
        selectedProjectIds: []
      };
      const expectedHtmlStartsWith = `<p><strong>Subject:</strong> ${feedback.subject}</p>
              <p><strong>Email:</strong> ${feedback.email}</p>
              <p><strong>Comment:</strong> ${feedback.comment}</p>
              <p><strong>Forward To Website Team:</strong> Yes</p>`;

      await sendFeedback(loginId, feedback);

      expect(smtpMail.send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: process.env.EMAIL_PUBLIC_COMMENT_LA_CITY,
          cc: process.env.EMAIL_PUBLIC_COMMENT_WEB_TEAM,
          subject: `TDM Feedback Submission - ${feedback.subject}`,
          text: expect.stringContaining(
            `TDM Feedback Submission - ${feedback.subject}`
          ),
          html: expect.stringContaining(expectedHtmlStartsWith)
        })
      );
    });

    it("should format referenced projects in sendFeedback", async () => {
      const loginId = null;
      const feedback = {
        subject: "Feedback with Project",
        comment: "Referenced project comment",
        forwardToWebTeam: false,
        email: "user@example.com"
      };
      const projects = [
        {
          id: 101,
          name: "Sample Project",
          formInputs: JSON.stringify({ PROJECT_ADDRESS: "123 Main St" }),
          dateCreated: new Date("2026-01-01T00:00:00Z"),
          dateModified: new Date("2026-01-02T00:00:00Z")
        }
      ];

      await sendFeedback(loginId, feedback, projects);

      expect(smtpMail.send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: process.env.EMAIL_PUBLIC_COMMENT_LA_CITY,
          cc: "",
          subject: `TDM Feedback Submission - ${feedback.subject}`,
          html: expect.stringContaining("Sample Project")
        })
      );
    });
  });
});
