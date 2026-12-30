import { useContext } from "react";
import ToastContext from "./ToastContext";

const useToast = () => {
  // The provider's value is already { add, remove } and stable across
  // renders; returning it as-is keeps it stable for effect dependencies
  return useContext(ToastContext);
};

export default useToast;
