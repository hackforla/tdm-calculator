import React, { useState, useEffect, useCallback, useMemo } from "react";
import PropTypes from "prop-types";
import UserContext from "../../contexts/UserContext";

const getUserFromLocalStorage = () => {
  const currentUser = localStorage.getItem("currentUser");
  if (currentUser) {
    try {
      const parsedAccount = JSON.parse(currentUser);
      return parsedAccount;
    } catch (err) {
      return {};
    }
  } else {
    return {};
  }
};

const TdmAuthProvider = ({ children }) => {
  const [account, setAccount] = useState(getUserFromLocalStorage());

  const checkUserExpiration = () => {
    if (account) {
      const now = new Date();
      const expirationDate = new Date(account.expiration);
      if (now > expirationDate) {
        updateAccount(null);
      }
    }
  };

  useEffect(() => {
    const intervalId = setInterval(checkUserExpiration, 5000); // Poll every 5 seconds
    return () => clearInterval(intervalId); // Cleanup on unmount
  });

  // Stable across renders, so consumers can list it as an effect dependency
  const updateAccount = useCallback(userAccount => {
    /*
      Storing user account object in Local Storage as well as state allows the
      login session to persist across browser sessions. It also allows a deep
      link to a protected client path be properly authenticated.
     */
    localStorage.setItem("currentUser", JSON.stringify(userAccount));
    setAccount(userAccount);
  }, []);

  const contextValue = useMemo(
    () => ({ account, updateAccount }),
    [account, updateAccount]
  );

  return (
    <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>
  );
};

TdmAuthProvider.propTypes = {
  children: PropTypes.any
};

export default TdmAuthProvider;
