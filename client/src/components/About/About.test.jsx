import React from "react";
import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { createMemoryRouter, Link, RouterProvider } from "react-router-dom";
import Logout from "components/Authorization/Logout";
import NavBarLogin from "components/Layout/NavBarLogin";
import TdmAuthProvider from "components/Layout/TdmAuthProvider";
import * as aboutService from "../../services/about.service";
import * as accountService from "../../services/account.service";
import About from "./About";

jest.mock("../../services/about.service");
jest.mock("../../services/account.service");
jest.mock("components/UI/QuillEditor", () => {
  // jest.mock factories can't use imports from outside their scope
  const PropTypes = require("prop-types");
  const QuillEditor = ({ value, onChange }) => (
    <textarea
      aria-label="Content"
      value={value}
      onChange={event => onChange(event.target.value)}
    />
  );
  QuillEditor.propTypes = {
    value: PropTypes.string,
    onChange: PropTypes.func.isRequired
  };
  return { QuillEditor };
});

const originalItems = [
  { id: 1, title: "First section", content: "<p>Original content</p>" },
  { id: 2, title: "Second section", content: "<p>More content</p>" }
];

async function renderAbout(isAdmin = true) {
  localStorage.setItem(
    "currentUser",
    JSON.stringify({
      email: "about-tester@example.com",
      firstName: "About",
      lastName: "Tester",
      isAdmin
    })
  );
  const router = createMemoryRouter(
    [
      {
        path: "/about",
        element: (
          <div id="body">
            <ul>
              <NavBarLogin classes={{}} setNavbarOpen={() => {}} />
            </ul>
            <Link to="/projects">My Projects</Link>
            <About />
          </div>
        )
      },
      { path: "/projects", element: <h1>My Projects</h1> },
      { path: "/logout", element: <Logout /> },
      { path: "/login", element: <h1>Login page</h1> }
    ],
    { initialEntries: ["/about"] }
  );

  const container = document.createElement("div");
  container.id = "root";
  document.body.appendChild(container);
  render(
    <TdmAuthProvider>
      <RouterProvider router={router} />
    </TdmAuthProvider>,
    { container }
  );

  await screen.findByText("Original content");
  return router;
}

function enterEditMode() {
  fireEvent.click(screen.getByRole("button", { name: /edit about page/i }));
}

function changeTitle(title) {
  fireEvent.click(
    screen.getByRole("button", { name: /edit title of about item 1/i })
  );
  const input = screen.getByDisplayValue("First section");
  fireEvent.change(input, { target: { value: title } });
  fireEvent.blur(input);
}

function navigateAway() {
  fireEvent.click(screen.getByRole("link", { name: "My Projects" }));
}

const originalRequest = global.Request;

beforeAll(() => {
  // JSDOM does not expose Request; the data router needs it for navigation.
  global.Request = class {
    constructor(url, init) {
      this.url = url;
      this.signal = init.signal;
      this.method = init.method || "GET";
    }
  };
});

afterAll(() => {
  global.Request = originalRequest;
});

beforeEach(() => {
  jest.clearAllMocks();
  aboutService.get.mockResolvedValue({ data: originalItems });
  aboutService.post.mockResolvedValue({});
  accountService.logout.mockResolvedValue({});
});

afterEach(() => {
  localStorage.removeItem("currentUser");
});

test("leaves without warning when editing mode has no changes", async () => {
  const router = await renderAbout();
  enterEditMode();
  expect(
    screen.getByRole("button", { name: /cancel changes/i }).querySelector("svg")
  ).toBeNull();
  navigateAway();
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
  expect(
    screen.queryByText("Unsaved changes will be lost")
  ).not.toBeInTheDocument();
});

test("cancel stays on the page and proceed discards changes", async () => {
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");
  navigateAway();

  expect(
    await screen.findByText("Unsaved changes will be lost")
  ).toBeInTheDocument();
  expect(
    screen.getByText(/unsaved changes to the About page/i)
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/about");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText("Updated title")).toBeInTheDocument();
  expect(
    screen.queryByText("Unsaved changes will be lost")
  ).not.toBeInTheDocument();

  navigateAway();
  fireEvent.click(await screen.findByRole("button", { name: "Proceed" }));
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
  expect(aboutService.post).not.toHaveBeenCalled();
});

test("content edits trigger the warning", async () => {
  await renderAbout();
  enterEditMode();
  fireEvent.click(
    screen.getByRole("button", { name: /edit content of about item 1/i })
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Content" }), {
    target: { value: "<p>Updated content</p>" }
  });
  navigateAway();
  expect(
    await screen.findByText("Unsaved changes will be lost")
  ).toBeInTheDocument();
});

test("canceling Logout keeps the account signed in and preserves About edits", async () => {
  const router = await renderAbout();
  const signedInAccount = localStorage.getItem("currentUser");
  enterEditMode();
  changeTitle("Updated title");

  fireEvent.click(screen.getByRole("link", { name: "Logout" }));
  fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

  expect(router.state.location.pathname).toBe("/about");
  expect(screen.getByRole("link", { name: "Logout" })).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /save edits/i })
  ).toBeInTheDocument();
  expect(screen.getByText("Updated title")).toBeInTheDocument();
  expect(localStorage.getItem("currentUser")).toBe(signedInAccount);
  expect(accountService.logout).not.toHaveBeenCalled();
});

test("confirming Logout discards About edits and signs out", async () => {
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");

  fireEvent.click(screen.getByRole("link", { name: "Logout" }));
  fireEvent.click(await screen.findByRole("button", { name: "Proceed" }));

  await screen.findByRole("heading", { name: "Login page" });
  expect(router.state.location.pathname).toBe("/login");
  expect(localStorage.getItem("currentUser")).toBe("null");
  expect(accountService.logout).toHaveBeenCalledTimes(1);
  expect(aboutService.post).not.toHaveBeenCalled();
});

test("successful Logout clears the account after leaving the Logout page", async () => {
  let finishLogout;
  accountService.logout.mockReturnValueOnce(
    new Promise(resolve => {
      finishLogout = resolve;
    })
  );
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");

  fireEvent.click(screen.getByRole("link", { name: "Logout" }));
  fireEvent.click(await screen.findByRole("button", { name: "Proceed" }));
  await screen.findByText("Logging out...");

  await act(async () => {
    await router.navigate(-1);
  });
  await screen.findByText("Original content");
  await act(async () => {
    finishLogout({});
  });

  expect(router.state.location.pathname).toBe("/about");
  expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  expect(localStorage.getItem("currentUser")).toBe("null");
  expect(accountService.logout).toHaveBeenCalledTimes(1);
});

test("adding a block triggers the warning", async () => {
  await renderAbout();
  enterEditMode();
  fireEvent.click(screen.getByRole("button", { name: "Add New About Block" }));
  navigateAway();
  expect(
    await screen.findByText("Unsaved changes will be lost")
  ).toBeInTheDocument();
});

test("cancel changes restores the original data and permits navigation", async () => {
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");
  fireEvent.click(screen.getByRole("button", { name: /cancel changes/i }));
  expect(screen.getByText("First section")).toBeInTheDocument();
  navigateAway();
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
});

test("successfully saving changes permits navigation", async () => {
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");
  fireEvent.click(screen.getByRole("button", { name: /save edits/i }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("button", { name: /edit about page/i });
  expect(aboutService.post).toHaveBeenCalledWith([
    { ...originalItems[0], title: "Updated title" },
    originalItems[1]
  ]);
  navigateAway();
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
});

test("non-admin users can leave normally", async () => {
  const router = await renderAbout(false);
  expect(
    screen.queryByRole("button", { name: /edit about page/i })
  ).not.toBeInTheDocument();
  navigateAway();
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
});

test("changing a title back to its original value permits navigation", async () => {
  const router = await renderAbout();
  enterEditMode();
  changeTitle("Updated title");
  fireEvent.click(
    screen.getByRole("button", { name: /edit title of about item 1/i })
  );
  const input = screen.getByDisplayValue("Updated title");
  fireEvent.change(input, { target: { value: "First section" } });
  fireEvent.blur(input);
  navigateAway();
  await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
  expect(
    screen.queryByText("Unsaved changes will be lost")
  ).not.toBeInTheDocument();
});
