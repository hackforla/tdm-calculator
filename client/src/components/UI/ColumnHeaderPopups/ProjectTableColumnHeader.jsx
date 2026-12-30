import React, { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import {
  MdOutlineFilterAlt,
  MdOutlineSwitchRight,
  MdOutlineSwitchLeft
} from "react-icons/md";
import { COLUMN_TYPE, rangePropertyNames } from "./Helpers";
import { createUseStyles } from "react-jss";
import { Popover } from "react-tiny-popover";
import DatePopup from "./DatePopup";
import UserPopup from "./UserPopup";
import StringPopup from "./StringPopup";
import StringListPopup from "./StringListPopup";
import NumberPopup from "./NumberPopup";
import BooleanPopup from "./BooleanPopup";
import VisibilityPopup from "./VisibilityPopup";
import StatusPopup from "./StatusPopup";
import SharedPopup from "./SharedPopup";
import VersionPopup from "./VersionPopup";
import { useTheme } from "react-jss";

const useStyles = createUseStyles(theme => ({
  container: {
    display: "flex",
    alignItems: "top",
    cursor: "pointer"
  },
  iconFilter: {
    color: theme.colorWhite,
    flexShrink: 0,
    fontSize: "1.2rem",
    marginLeft: "0rem",
    marginRight: "0.72rem",
    "&.active": {
      borderBottom: "1px solid #fff"
    },
    "&:hover": {
      backgroundColor: theme.colorWhite,
      color: theme.colorLADOT,
      borderRadius: "12.5%",
      cursor: "pointer"
    }
  },
  sortIcon: {
    fontSize: "1.2rem",
    transform: "rotate(90deg)",
    flexShrink: 0,
    marginLeft: "-0.1rem",
    marginRight: "-0.2rem"
  },
  reactTinyPopoverContainer: {
    color: "orange"
  },
  popoverContent: {
    ...theme.typography.paragraph1,
    color: theme.colorText,
    textAlign: "left",
    backgroundColor: theme.colorWhite,
    borderWidth: "1px",
    borderColor: theme.colorGSray,
    borderRadius: "5px",
    padding: "20px",
    boxShadow:
      "0px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 0px rgba(0,0,0,0.3)",
    overflow: "auto",
    boxSizing: "border-box",
    width: "288px",
    maxWidth: "calc(100vw - 32px)"
  }
}));

const ColumnHeader = React.forwardRef((props, ref) => {
  const { header, order, orderByOrdinal, isFilterApplied, onClick } = props;
  const theme = useTheme();
  const classes = useStyles(theme);

  return (
    <div ref={ref} className={classes.container} onClick={onClick}>
      <span style={{ marginRight: "0.5rem" }}>{header.label}</span>
      {orderByOrdinal ? <span>{orderByOrdinal}</span> : null}

      {order === "asc" && orderByOrdinal ? (
        <MdOutlineSwitchRight className={classes.sortIcon} />
      ) : orderByOrdinal ? (
        <MdOutlineSwitchLeft className={classes.sortIcon} />
      ) : null}

      <MdOutlineFilterAlt
        className={`${classes.iconFilter} ${isFilterApplied() ? "active" : ""}`}
        alt={`Show column filter and sort popup`}
      />
    </div>
  );
});

ColumnHeader.displayName = "ColumnHeader";

ColumnHeader.propTypes = {
  onClick: PropTypes.func,
  header: PropTypes.any,
  isFilterApplied: PropTypes.func,
  order: PropTypes.string,
  orderBy: PropTypes.string,
  orderByOrdinal: PropTypes.number
};

const ProjectTableColumnHeader = ({
  projects,
  filter,
  header,
  criteria,
  setCriteria,
  order,
  orderBy,
  orderByOrdinal,
  setSort,
  setCheckedProjectIds,
  setSelectAllChecked,
  calculations
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const columnHeaderRef = useRef(null);
  const popoverContentRef = useRef(null);
  const suppressNextOutsideClickRef = useRef(false);
  const internalInteractionTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (internalInteractionTimeoutRef.current) {
        clearTimeout(internalInteractionTimeoutRef.current);
      }
    };
  }, []);

  // Filter is considered Applied if it is not set
  // to the default criteria values.
  const isFilterApplied = () => {
    if (header.popupType === COLUMN_TYPE.SHARED) {
      return criteria.sharedList?.length > 0;
    }
    let propertyName = header.id;
    if (
      header.popupType === COLUMN_TYPE.USER ||
      header.popupType === COLUMN_TYPE.STRING ||
      header.popupType === COLUMN_TYPE.NUMBER ||
      header.popupType === COLUMN_TYPE.STRING_LIST ||
      header.popupType === COLUMN_TYPE.VERSION
    ) {
      const listPropertyName = propertyName + "List";
      const listValue = criteria[listPropertyName];

      const isListFilterApplied =
        Array.isArray(listValue) && listValue.length > 0;

      return isListFilterApplied;
    }
    if (header.popupType === COLUMN_TYPE.BOOLEAN) {
      return criteria[header.id] !== null;
    }
    if (
      header.popupType === COLUMN_TYPE.NUMBER ||
      header.popupType === COLUMN_TYPE.DATETIME
    ) {
      const { start, end } = rangePropertyNames(header.id);
      return criteria[start] || criteria[end];
    }
    if (header.popupType === COLUMN_TYPE.VISIBILITY) {
      return criteria.visibility !== "visible";
    }
    if (header.popupType === COLUMN_TYPE.STATUS) {
      return criteria.type !== "all";
    }
    if (header.id === "dro") {
      return criteria.droList?.length > 0; // Use optional chaining
    }
    if (header.id === "adminNotes") {
      return (criteria.adminNotes || "").length > 0; // Set default empty string
    }
    return false;
  };

  const handlePopoverToggle = flag => {
    setIsPopoverOpen(flag);
  };

  const handleClickOutside = event => {
    if (suppressNextOutsideClickRef.current) {
      suppressNextOutsideClickRef.current = false;
      if (internalInteractionTimeoutRef.current) {
        clearTimeout(internalInteractionTimeoutRef.current);
        internalInteractionTimeoutRef.current = null;
      }
      return;
    }

    const target = event?.target;

    if (!target) {
      handlePopoverToggle(false);
      return;
    }

    const isWithinTrigger = columnHeaderRef.current?.contains(target);
    const isWithinContent = popoverContentRef.current?.contains(target);

    if (isWithinTrigger || isWithinContent) {
      return;
    }

    if (target instanceof Element) {
      const isWithinDatepicker = target.closest(
        ".react-datepicker, .react-datepicker__portal"
      );

      if (isWithinDatepicker) {
        return;
      }
    }

    handlePopoverToggle(false);
  };

  const handleInternalInteraction = () => {
    suppressNextOutsideClickRef.current = true;

    if (internalInteractionTimeoutRef.current) {
      clearTimeout(internalInteractionTimeoutRef.current);
    }

    internalInteractionTimeoutRef.current = setTimeout(() => {
      suppressNextOutsideClickRef.current = false;
      internalInteractionTimeoutRef.current = null;
    }, 150);
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        textAlign: "left"
      }}
    >
      {header.id !== "checkAllProjects" &&
      header.id !== "contextMenu" &&
      header.id !== "editIcon" ? (
        <Popover
          containerStyle={{ zIndex: 20 }}
          isOpen={isPopoverOpen}
          onClickOutside={handleClickOutside}
          clickOutsideCapture={true}
          positions={["bottom", "left", "right", "top"]} // preferred positions by priority
          align="start"
          padding={10}
          content={
            <div
              ref={popoverContentRef}
              className={classes.popoverContent}
              onMouseDownCapture={handleInternalInteraction}
              onTouchStartCapture={handleInternalInteraction}
            >
              {!header.popupType ? null : header.popupType ===
                COLUMN_TYPE.DATETIME ? (
                <DatePopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                />
              ) : header.popupType === COLUMN_TYPE.BOOLEAN ? (
                <BooleanPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                />
              ) : header.popupType === COLUMN_TYPE.USER ? (
                <UserPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                />
              ) : header.popupType === COLUMN_TYPE.STRING ? (
                <StringPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                />
              ) : header.popupType === COLUMN_TYPE.STRING_LIST ? (
                <StringListPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                />
              ) : header.popupType === COLUMN_TYPE.NUMBER ? (
                <NumberPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                />
              ) : header.popupType === COLUMN_TYPE.VISIBILITY ? (
                <VisibilityPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                />
              ) : header.popupType === COLUMN_TYPE.SHARED ? (
                <SharedPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                />
              ) : header.popupType === COLUMN_TYPE.STATUS ? (
                <StatusPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                />
              ) : header.popupType === COLUMN_TYPE.VERSION ? (
                <VersionPopup
                  close={() => handlePopoverToggle(false)}
                  header={header}
                  criteria={criteria}
                  setCriteria={setCriteria}
                  order={order}
                  orderBy={orderBy}
                  setSort={setSort}
                  setCheckedProjectIds={setCheckedProjectIds}
                  setSelectAllChecked={setSelectAllChecked}
                  projects={projects}
                  filter={filter}
                  calculations={calculations}
                />
              ) : null}
            </div>
          }
        >
          <ColumnHeader
            ref={columnHeaderRef}
            onClick={() => setIsPopoverOpen(!isPopoverOpen)}
            header={header}
            isFilterApplied={() => isFilterApplied()}
            order={order}
            orderBy={orderBy}
            orderByOrdinal={orderByOrdinal}
          ></ColumnHeader>
        </Popover>
      ) : header.label ? (
        <div style={{ color: "magenta" }}>{header.label}</div>
      ) : (
        <div className="sr-only">{header.id}</div>
      )}
    </div>
  );
};

ProjectTableColumnHeader.propTypes = {
  projects: PropTypes.any,
  filter: PropTypes.func,
  header: PropTypes.any,
  criteria: PropTypes.any,
  setCriteria: PropTypes.func,
  order: PropTypes.string,
  orderBy: PropTypes.string,
  orderByOrdinal: PropTypes.number,
  setSort: PropTypes.func,
  setCheckedProjectIds: PropTypes.func,
  setSelectAllChecked: PropTypes.func,
  calculations: PropTypes.object
};

export default ProjectTableColumnHeader;
