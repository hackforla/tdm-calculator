import React, { useState } from "react";
import PropTypes from "prop-types";
import { MdExpandMore, MdExpandLess } from "react-icons/md";
import { createUseStyles } from "react-jss";

const useStyles = createUseStyles({
  root: {
    display: "flex",
    alignItems: "flex-start",
    minWidth: 0,
    flex: 1,
    paddingRight: "1rem",
    boxSizing: "border-box"
  },
  text: {
    minWidth: 0,
    flex: 1
  },
  collapsed: {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  expanded: {
    whiteSpace: "normal",
    overflow: "visible",
    overflowWrap: "anywhere"
  },
  toggleButton: {
    background: "transparent",
    border: "none",
    padding: 0,
    margin: "0 0 0 0.25rem",
    width: "1.25rem",
    height: "1.25rem",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    flexShrink: 0,
    color: "inherit"
  }
});

const ExpandableOptionLabel = ({ text }) => {
  const classes = useStyles();
  const [expanded, setExpanded] = useState(false);
  const labelText = text == null ? "" : String(text);
  const canExpand = labelText.length > 25;
  const displayedText =
    canExpand && !expanded ? `${labelText.slice(0, 25)}\u2026` : labelText;

  if (!canExpand) {
    return (
      <span className={`${classes.text} ${classes.collapsed}`}>
        {labelText}
      </span>
    );
  }

  return (
    <span className={classes.root}>
      <span
        className={`${classes.text} ${
          expanded ? classes.expanded : classes.collapsed
        }`}
      >
        {displayedText}
      </span>
      <button
        type="button"
        className={classes.toggleButton}
        aria-label={expanded ? "Collapse full text" : "Expand full text"}
        aria-expanded={expanded}
        onClick={e => {
          e.stopPropagation();
          e.preventDefault();
          setExpanded(value => !value);
        }}
      >
        {expanded ? (
          <MdExpandLess aria-hidden="true" />
        ) : (
          <MdExpandMore aria-hidden="true" />
        )}
      </button>
    </span>
  );
};

ExpandableOptionLabel.propTypes = {
  text: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};

export default ExpandableOptionLabel;
