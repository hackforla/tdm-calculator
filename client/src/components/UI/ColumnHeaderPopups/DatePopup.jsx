import React, { useState } from "react";
import PropTypes from "prop-types";
import { createUseStyles, useTheme } from "react-jss";
import Button from "../../Button/Button";
import RadioButton from "../RadioButton";
import "react-datepicker/dist/react-datepicker.css";
import DateRangePicker from "../DateRangePicker";
import CloseBox from "../CloseBox";
import { dateRangePropertyNames } from "./Helpers";

const useStyles = createUseStyles(theme => ({
  container: {
    display: "flex",
    flexDirection: "column"
  },
  closeBox: {
    position: "absolute",
    top: "0",
    right: "0"
  }
}));

const DatePopup = ({
  close,
  header,
  criteria,
  setCriteria,
  order,
  orderBy,
  setSort,
  setCheckedProjectIds,
  setSelectAllChecked
}) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const { start: startDatePropertyName, end: endDatePropertyName } =
    dateRangePropertyNames(header.id);

  const [newOrder, setNewOrder] = useState(
    header.id !== orderBy ? null : order
  );
  const [newStartDate, setNewStartDate] = useState(
    criteria[startDatePropertyName]
  );
  const [newEndDate, setNewEndDate] = useState(criteria[endDatePropertyName]);

  const setDefault = () => {
    setNewStartDate(null);
    setNewEndDate(null);
    setNewOrder(null);
    if (setCheckedProjectIds) setCheckedProjectIds([]);
    if (setSelectAllChecked) setSelectAllChecked(false);
  };

  const applyChanges = () => {
    setCriteria({
      ...criteria,
      [startDatePropertyName]: newStartDate,
      [endDatePropertyName]: newEndDate
    });

    setSort(header.id, newOrder);

    if (setCheckedProjectIds) setCheckedProjectIds([]);
    if (setSelectAllChecked) setSelectAllChecked(false);
    close();
  };

  return (
    <div className={classes.container}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <CloseBox
          onClick={close}
          aria-label="Close popup"
          className={classes.closeBox}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <RadioButton
          label="Sort Newest to Oldest"
          value="desc"
          checked={newOrder === "desc"}
          onChange={() => setNewOrder("desc")}
        />
        <RadioButton
          label="Sort Oldest to Newest"
          value="asc"
          checked={newOrder === "asc"}
          onChange={() => setNewOrder("asc")}
        />
        <hr style={{ width: "100%" }} />
      </div>
      <div id="calendarPortal">
        <DateRangePicker
          startDate={newStartDate}
          endDate={newEndDate}
          setStartDate={date => {
            setNewStartDate(date);
          }}
          setEndDate={date => {
            setNewEndDate(date);
          }}
          startDatePlaceholder="Start Date"
          endDatePlaceholder="End Date"
        />
      </div>

      <hr style={{ width: "100%" }} />
      <div style={{ display: "flex" }}>
        <Button onClick={setDefault} variant="secondary">
          Reset
        </Button>
        <Button onClick={applyChanges} variant="primary">
          Apply
        </Button>
      </div>
    </div>
  );
};

DatePopup.propTypes = {
  close: PropTypes.func,
  header: PropTypes.any,
  criteria: PropTypes.any,
  setCriteria: PropTypes.func,
  order: PropTypes.string,
  orderBy: PropTypes.string,
  setSort: PropTypes.func,
  setCheckedProjectIds: PropTypes.func,
  setSelectAllChecked: PropTypes.func
};

export default DatePopup;
