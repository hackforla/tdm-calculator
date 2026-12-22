import React, { useState } from "react";
import PropTypes from "prop-types";
import Button from "../../Button/Button";
import RadioButton from "../RadioButton";
import CloseBox from "../CloseBox";
import { createUseStyles, useTheme } from "react-jss";
import { rangePropertyNames } from "./Helpers";

const useStyles = createUseStyles(() => ({
  container: {
    display: "flex",
    flexDirection: "column"
  },
  closeBox: {
    position: "absolute",
    top: "0",
    right: "0"
  },
  input: {
    width: "92%",
    maxWidth: "92%"
  }
}));

const NumberPopup = ({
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
  const property = header.id;
  const theme = useTheme();
  const classes = useStyles(theme);

  const [newOrder, setNewOrder] = useState(
    header.id !== orderBy ? null : order
  );
  const { start: minValuePropertyName, end: maxValuePropertyName } =
    rangePropertyNames(property);

  const [newMinValue, setNewMinValue] = useState(
    criteria[minValuePropertyName]
  );
  const [newMaxValue, setNewMaxValue] = useState(
    criteria[maxValuePropertyName]
  );

  const setDefault = () => {
    setNewMinValue(null);
    setNewMaxValue(null);
    setNewOrder(null);
    if (setCheckedProjectIds) setCheckedProjectIds([]);
    if (setSelectAllChecked) setSelectAllChecked(false);
  };

  const applyChanges = () => {
    setCriteria({
      ...criteria,
      [minValuePropertyName]: newMinValue,
      [maxValuePropertyName]: newMaxValue
    });

    setSort(header.id, newOrder);

    if (setCheckedProjectIds) setCheckedProjectIds([]);
    if (setSelectAllChecked) setSelectAllChecked(false);
    close();
  };

  const handleInputChange = e => {
    // An empty box means no limit; 0 is a real limit
    const value = e.target.value === "" ? null : Number(e.target.value);
    if (e.target.name === "minValue") {
      setNewMinValue(value);
    } else if (e.target.name === "maxValue") {
      setNewMaxValue(value);
    }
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
          label="Sort Ascending"
          value="asc"
          checked={newOrder === "asc"}
          onChange={() => setNewOrder("asc")}
        />
        <RadioButton
          label="Sort Descending"
          value="desc"
          checked={newOrder === "desc"}
          onChange={() => setNewOrder("desc")}
        />
        <hr style={{ width: "100%" }} />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "baseline"
        }}
      >
        <div>
          <span>Minimum:&nbsp;</span>
          <input
            name="minValue"
            type="number"
            onChange={handleInputChange}
            value={newMinValue ?? ""}
            className={classes.input}
          />
        </div>
        <div>
          <span>Maximum:&nbsp;</span>
          <input
            name="maxValue"
            type="number"
            onChange={handleInputChange}
            value={newMaxValue ?? ""}
            className={classes.input}
          />
        </div>
      </div>

      <hr style={{ width: "100%" }} />
      <div style={{ display: "flex", justifyContent: "center" }}>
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

NumberPopup.propTypes = {
  projects: PropTypes.any,
  filter: PropTypes.func,
  close: PropTypes.func,
  header: PropTypes.any,
  criteria: PropTypes.any,
  setCriteria: PropTypes.func,
  order: PropTypes.string,
  orderBy: PropTypes.string,
  setSort: PropTypes.func,
  setCheckedProjectIds: PropTypes.func,
  setSelectAllChecked: PropTypes.func,
  droOptions: PropTypes.array
};

export default NumberPopup;
