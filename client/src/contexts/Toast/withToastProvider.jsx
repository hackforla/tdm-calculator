import React, { useState, useCallback, useMemo } from "react";
import { createUseStyles } from "react-jss";
import { createPortal } from "react-dom";
import ToastContext from "./ToastContext";
import Toast from "./Toast";
import PropTypes from "prop-types";

const useStyles = createUseStyles({
  toast: {
    alignItems: "center",
    display: "flex",
    justifyContent: "center"
  }
});

const generateUEID = () => {
  let first = (Math.random() * 46656) | 0;
  let second = (Math.random() * 46656) | 0;
  first = ("000" + first.toString(36)).slice(-3);
  second = ("000" + second.toString(36)).slice(-3);

  return first + second;
};

const withToastProvider = Component => {
  const ToastProvider = props => {
    const { contentContainerRef, appContainerRef } = props;
    const classes = useStyles();
    const [toasts, setToasts] = useState([]);
    // add and remove use functional updates so they stay stable across
    // renders, and so consumers can list them as effect dependencies
    const add = useCallback((content, options = {}) => {
      const id = generateUEID();
      setToasts(current => [...current, { id, content, ...options }]);
    }, []);

    const remove = useCallback(
      id => setToasts(current => current.filter(t => t.id !== id)),
      []
    );

    const contextValue = useMemo(() => ({ add, remove }), [add, remove]);
    const contentContainer = contentContainerRef
      ? contentContainerRef.current
      : null;
    const appContainer = appContainerRef ? appContainerRef.current : null;

    return (
      <ToastContext.Provider value={contextValue}>
        <Component {...props} />
        {toasts.map(t => {
          const portalTarget =
            t.contentContainerRef?.current ||
            contentContainer ||
            appContainer ||
            document.body;

          return createPortal(
            <div className={classes.toast} key={t.id}>
              <Toast
                remove={() => remove(t.id)}
                variant={t.variant || "default"}
              >
                {t.content}
              </Toast>
            </div>,
            portalTarget
          );
        })}
      </ToastContext.Provider>
    );
  };

  ToastProvider.propTypes = {
    contentContainerRef: PropTypes.shape({
      current: PropTypes.object
    }),
    appContainerRef: PropTypes.shape({
      current: PropTypes.object
    })
  };

  return ToastProvider;
};

export default withToastProvider;
