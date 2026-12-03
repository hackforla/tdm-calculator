const smtpService = require("./smtp.service");
const { pool, poolConnect } = require("./tedious-pool");
const mssql = require("mssql");

const clientUrl = process.env.CLIENT_URL;
const laCityEmail = process.env.EMAIL_PUBLIC_COMMENT_LA_CITY;
const webTeamEmail = process.env.EMAIL_PUBLIC_COMMENT_WEB_TEAM;
const notificationReceiverEmail = process.env.EMAIL_RECEIVER;
const droCentralEmail = process.env.DRO_CENTRAL_EMAIL;
const droValleyEmail = process.env.DRO_VALLEY_EMAIL;
const droWestsideEmail = process.env.DRO_WESTSIDE_EMAIL;

/* 
  This service formats and sends the various emails from the app 
*/

const formatDates = date => {
  return new Date(date)
    .toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    })
    .replace(",", "");
};

const escapeHtml = value =>
  String(value).replace(
    /[&<>"']/g,
    character =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[character]
  );

const sendVerifyUpdateConfirmation = async (email, token) => {
  const msg = {
    to: `${email}`,
    subject: "Verify Your Account Updates",
    text: "Verify Your Account Updates",
    html: `<p>Hello, your account has been updated.</p>
              <p>If you did not update your account please notify <a href = "mailto: ladot@lacity.org">ladot@lacity.org</a>.</p>
              <p><a href="${clientUrl}/confirm/${token}">Verify Account Updates</a></p>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`
  };
  return smtpService.send(msg);
};

const sendRegistrationConfirmation = async (email, token) => {
  const msg = {
    to: `${email}`,
    subject: "Verify Your Account",
    text: "Verify your account",
    html: `<p>Hello, please click the following link to verify your account.</p>
              <p><a href="${clientUrl}/confirm/${token}">Verify Me</a></p>
              <p>If you did not create a new account or update your account please notify <a href = "mailto: ladot@lacity.org">ladot@lacity.org</a>.</p>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`
  };
  return smtpService.send(msg);
};

const sendResetPasswordConfirmation = async (email, token) => {
  const msg = {
    to: `${email}`,
    subject: "Confirm Password Reset for TDM Calculator",
    text: "Confirm Password Reset for TDM Calculator",
    html: `<p>Hello, please click the following link to reset your password for TDM Calculator.</p>
              <br>
              <p><a href="${clientUrl}/resetPassword/${token}">Reset Password</a></p>
              <br>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`
  };
  return smtpService.send(msg);
};

const sendPermissionUpgradeNotification = async (
  account,
  upgradedRoles,
  updatedBy
) => {
  const accountName =
    `${account.firstName || ""} ${account.lastName || ""}`.trim();
  const roles = upgradedRoles.join(", ");
  const updatedByEmail =
    (updatedBy && updatedBy.email) || "Unknown security administrator";
  const subject = `TDM account permissions upgraded: ${account.email}`;
  const text = [
    "TDM Calculator account permissions were upgraded.",
    `Account: ${accountName || "Unknown"} (${account.email})`,
    `Permissions granted: ${roles}`,
    `Updated by: ${updatedByEmail}`
  ].join("\n");
  const safeAccountName = escapeHtml(accountName || "Unknown");
  const safeAccountEmail = escapeHtml(account.email);
  const safeRoles = escapeHtml(roles);
  const safeUpdatedByEmail = escapeHtml(updatedByEmail);
  const html = `<p>TDM Calculator account permissions were upgraded.</p>
              <p><strong>Account:</strong> ${safeAccountName} (${safeAccountEmail})</p>
              <p><strong>Permissions granted:</strong> ${safeRoles}</p>
              <p><strong>Updated by:</strong> ${safeUpdatedByEmail}</p>`;

  return smtpService.send({
    to: notificationReceiverEmail,
    subject,
    text,
    html
  });
};

const sendFeedback = async (loginId, feedback, projects) => {
  try {
    const { subject, comment, forwardToWebTeam } = feedback;

    // Resolve email from Login record
    let userEmail = "Anonymous";
    if (loginId) {
      await poolConnect;
      const request = pool.request();
      request.input("id", mssql.Int, loginId);
      const response = await request.execute("Login_SelectById");

      if (response.recordset && response.recordset.length > 0) {
        userEmail = response.recordset[0].email || "Anonymous";
      }
    } else if (feedback.email) {
      userEmail = feedback.email;
    }

    // Build email body
    let body = ` <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Comment:</strong> ${comment}</p>
              <p><strong>Forward To Website Team:</strong> ${
                forwardToWebTeam ? "Yes" : "No"
              }</p>
              `;

    // Format projects table if any exist
    if (projects && projects.length > 0) {
      body +=
        `<p><strong>Referenced Project(s)</strong></p>
        <p>Clicking on a link to one of the TDM Plans will allow you to log in to TDM, then, once login is successful, it will open the TDM Plan.</p>
        <table style="list-style-type:none">
        <tr>
          <th style="text-align:left;">TDM Plan Name</th>
          <th style="text-align:left;">Address</th>
          <th style="text-align:left;">Date Saved</th>
          <th style="text-align:left;">Date Created</th>
          <th style="text-align:left;">Link</th>
        </tr>` +
        projects
          .map(project => {
            let address = "N/A";
            try {
              const formInputs =
                typeof project.formInputs === "string"
                  ? JSON.parse(project.formInputs)
                  : project.formInputs;
              if (formInputs && formInputs.PROJECT_ADDRESS) {
                address = formInputs.PROJECT_ADDRESS;
              }
            } catch {
              address = "N/A";
            }

            return `<tr>
              <td>${project.name || project.projectName || "N/A"}</td>
              <td>${address}</td>
              <td>${formatDates(project.dateModified)}</td>
              <td>${formatDates(project.dateCreated)}</td>
              <td><a href="${clientUrl}/login?projectId=${project.id}">${clientUrl}/login?projectId=${project.id}</a></td>
            </tr>`;
          })
          .join("") +
        "</table></div>";
    }

    // Send email via smtpService
    const msg = {
      to: laCityEmail,
      cc: forwardToWebTeam ? webTeamEmail : "",
      subject: `TDM Feedback Submission - ${subject}`,
      text: `TDM Feedback Submission - ${subject}`,
      html: body
    };

    return smtpService.send(msg);
  } catch (err) {
    console.error(err);
    return Promise.reject("Sending email to LA City or Website team failed.");
  }
};

const sendSnapshotSubmissionToDRO = async (projectId, droId) => {
  const droEmail = {
    1: droCentralEmail,
    2: droValleyEmail,
    3: droWestsideEmail
  };
  const droName = {
    1: "Metro Development Review Office",
    2: "Valley Development Review Office",
    3: "West Los Angeles Development Review Office"
  };

  const msg = {
    to: `${droEmail[droId]}`,
    subject: `New Snapshot Submission for DRO: ${droName[droId]}`,
    text: `New Snapshot Submission for DRO: ${droName[droId]}`,
    html: `<p>Sample Email For Snapshot Submittal Notification</p>
              <br>
              <p>Hello, there's a new snapshot submission. Please click the following link to view the snapshot
              <br>
              <p><a href="${clientUrl}/calculation/5/${projectId}">Visit Application Snapshot</a></p>
              <br>
              <p>Thanks,</p>
              <p>TDM Calculator Team</p>`
  };
  return smtpService.send(msg);
};

module.exports = {
  sendVerifyUpdateConfirmation,
  sendRegistrationConfirmation,
  sendResetPasswordConfirmation,
  sendPermissionUpgradeNotification,
  sendFeedback,
  sendSnapshotSubmissionToDRO
};
