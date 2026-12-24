import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import UserContext from "../../contexts/UserContext";
import * as accountService from "../../services/account.service";
import {
  SORT_CRITERIA_STORAGE_TAG,
  FILTER_CRITERIA_STORAGE_TAG,
  TAB_FILTER_CRITERIA_STORAGE_TAG,
  PROJECT_VIEW_PREFERENCES_STORAGE_TAG
} from "../../helpers/Constants";

const Logout = () => {
  const navigate = useNavigate();
  const { updateAccount } = useContext(UserContext);
  const logoutRequest = useRef(null);
  const [logoutFailed, setLogoutFailed] = useState(false);

  useEffect(() => {
    let active = true;
    if (logoutRequest.current === null) {
      logoutRequest.current = accountService.logout().then(() => {
        updateAccount(null);
        sessionStorage.removeItem(SORT_CRITERIA_STORAGE_TAG);
        sessionStorage.removeItem(FILTER_CRITERIA_STORAGE_TAG);
        sessionStorage.removeItem(TAB_FILTER_CRITERIA_STORAGE_TAG);
        sessionStorage.removeItem(PROJECT_VIEW_PREFERENCES_STORAGE_TAG);
      });
    }
    logoutRequest.current.then(
      () => {
        if (active) navigate("/login");
      },
      () => {
        if (active) setLogoutFailed(true);
      }
    );

    return () => {
      active = false;
    };
  }, [navigate, updateAccount]);

  if (logoutFailed) {
    return <div role="alert">Unable to log out. Please try again.</div>;
  }
  return <div>Logging out...</div>;
};

export default Logout;
