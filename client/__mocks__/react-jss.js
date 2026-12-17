import React from "react";
import { jssTheme } from "../src/styles/theme";

export const createUseStyles = () => () => ({});
export const useTheme = () => jssTheme;
/* eslint-disable react/prop-types */
export const ThemeProvider = ({ children }) => <>{children}</>;
export const JssProvider = ({ children }) => <>{children}</>;

export default {
  createUseStyles,
  useTheme,
  ThemeProvider,
  JssProvider
};
