import React, { useRef } from "react";
import "./styles/App.scss";
import {
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
  Route,
  Navigate
} from "react-router-dom";
import RequireAuth from "./components/Authorization/RequireAuth";
import Loader from "react-loader";

// Layout Routes
import ClientAreaLayout from "./components/Layout/ClientAreaLayout";
import CalculationContextLayout from "./components/Layout/CalculationContextLayout";
import PlainSidebarLayout from "./components/Layout/PlainSidebarLayout";

// Path Routes
import TdmCalculationContainer from "./components/ProjectWizard/TdmCalculationContainer";
import ProjectsPage from "./components/Projects/ProjectsPage";
import About from "./components/About/About";
import Design from "./components/Design/Design";
import TermsAndConditionsPage from "./components/TermsAndConditions/TermsAndConditionsPage";
import ChecklistPage from "./components/Checklist/ChecklistPage";
import PrivacyPolicy from "./components/PrivacyPolicy";
import Register from "./components/Authorization/Register";
import UpdateAccount from "./components/Authorization/UpdateAccount";
import ConfirmEmail from "./components/Authorization/ConfirmEmail";
import Login from "./components/Authorization/Login";
import Unauthorized from "./components/Authorization/Unauthorized";
import Admin from "./components/Admin/Admin";
import Security from "./components/Security/Security";
import FaqView from "./components/Faq/FaqView";
import ResetPassword from "./components/Authorization/ResetPassword";
import ForgotPassword from "./components/Authorization/ForgotPassword";
import Feedback from "./components/Feedback/FeedbackPage";
import ErrorPage from "./components/ErrorPage";
import RouteErrorBoundary from "./components/ErrorBoundary";
import Offline from "./components/Offline";
import Logout from "./components/Authorization/Logout";
import SubmissionsPage from "./components/Submissions/SubmissionsPage";
import ManageSubmissionsPage from "./components/ManageSubmissions/ManageSubmissionsPage";
import { getConfigs } from "./helpers/Config";
import { getCalculations } from "./helpers/Calculations";

const calculationPath = "/calculation/:page/:projectId?/*";
const sharedProjectPath = "/projects/:projectId?";

const App = () => {
  const contentContainerRef = useRef();
  const appContainerRef = useRef();

  const router = createBrowserRouter(
    createRoutesFromElements(
      <Route
        path="/"
        element={
          <div>
            <ClientAreaLayout appContainerRef={appContainerRef} />
          </div>
        }
        loader={async () => {
          const configs = await getConfigs();
          return { configs };
        }}
        HydrateFallback={() => {
          return (
            <div
              style={{
                width: "100%",
                height: "80vh",
                display: "flex",
                justifyContent: "center",
                alignItems: "center"
              }}
            >
              <Loader loaded={false} className="spinner" left="auto" />
            </div>
          );
        }}
        errorElement={<RouteErrorBoundary />}
      >
        {/* These routes depend on ConfigContext and CalculationContext */}
        <Route
          element={
            <div>
              <CalculationContextLayout />
            </div>
          }
          loader={async () => {
            const calculations = await getCalculations(true);
            return { calculations };
          }}
          HydrateFallback={() => {
            return (
              <div
                style={{
                  width: "100%",
                  height: "80vh",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center"
                }}
              >
                <Loader loaded={false} className="spinner" left="auto" />
              </div>
            );
          }}
        >
          <Route
            path="/projects"
            element={
              <RequireAuth>
                <ProjectsPage contentContainerRef={contentContainerRef} />
              </RequireAuth>
            }
          />
          <Route
            path={sharedProjectPath}
            element={
              <TdmCalculationContainer
                contentContainerRef={contentContainerRef}
              />
            }
          />
          <Route
            path={calculationPath}
            element={
              <TdmCalculationContainer
                contentContainerRef={contentContainerRef}
              />
            }
          />
          <Route
            path="/calculation"
            element={<Navigate to="/calculation/1/0" />}
          />
          <Route
            path="/admin"
            element={<Navigate to="/programguidelines" replace />}
          />
          <Route
            path="/programguidelines"
            element={
              <RequireAuth roles={["isAdmin"]}>
                <Admin />
              </RequireAuth>
            }
          />
          <Route
            path="/feedback"
            element={
              <RequireAuth>
                <Feedback contentContainerRef={contentContainerRef} />
              </RequireAuth>
            }
          />
          <Route
            path="/submissions"
            element={
              <RequireAuth>
                <SubmissionsPage contentContainerRef={contentContainerRef} />
              </RequireAuth>
            }
          />
          <Route
            path="/managesubmissions"
            element={
              <RequireAuth roles={["isAdmin"]}>
                <ManageSubmissionsPage
                  contentContainerRef={contentContainerRef}
                />
              </RequireAuth>
            }
          />
        </Route>

        {/* These routes either have no sidebar or use a custom sidebar */}
        <Route path="/" element={<Navigate to={"/calculation/1/0"} />} />
        <Route path="/design" element={<Design />} />
        <Route path="/offline" element={<Offline />} />
        <Route
          path="/security/:tab?"
          element={
            <RequireAuth roles={["isSecurityAdmin"]}>
              <Security contentContainerRef={contentContainerRef} />
            </RequireAuth>
          }
        />
        {/* Old routes, now tabs of the Security page */}
        <Route
          path="/roles"
          element={<Navigate to="/security/accounts" replace />}
        />
        <Route
          path="/archivedaccounts"
          element={<Navigate to="/security/archived-accounts" replace />}
        />
        <Route
          path="/archivedprojects"
          element={<Navigate to="/security/archived-tdm-plans" replace />}
        />
        {/* Layout Route adds plain Sidebar */}
        <Route
          element={
            <div>
              <PlainSidebarLayout />
            </div>
          }
        >
          <Route path="/about" element={<About />} />
          {/* TODO:  update FAQ to use checklist link, redirect for now. */}
          <Route path="/faqs/true" element={<Navigate to="/checklist" />} />
          <Route path="/checklist" element={<ChecklistPage />} />
          <Route
            path="/termsandconditions"
            element={<TermsAndConditionsPage />}
          />
          <Route path="/privacypolicy" element={<PrivacyPolicy />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/register/:email?" element={<Register />} />
          <Route
            path="/updateaccount/:email?"
            element={
              <RequireAuth>
                <UpdateAccount />
              </RequireAuth>
            }
          />
          <Route path="/confirm/:token?" element={<ConfirmEmail />} />
          <Route path="/login/:email?" element={<Login />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/forgotpassword" element={<ForgotPassword />} />
          <Route path="/resetPassword/:token" element={<ResetPassword />} />

          <Route path="/faqs" element={<FaqView />} />
          <Route path="*" element={<ErrorPage />} />
        </Route>
      </Route>
    )
  );

  return (
    <div>
      <RouterProvider router={router} />
    </div>
  );
};

export default App;
