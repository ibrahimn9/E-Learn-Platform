import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import auth from "../services/auth";
import { useStateContext } from "../context/StateContext";

const Landing = () => {
  const navigate = useNavigate();
  const { setUserData } = useStateContext();
  const loadSession = async () => {
    try {
      const response = await auth.me();
      setUserData(response.data);
      navigate(`/${response.data.role}/${response.data.userData.id}`);
    } catch (error) {
      navigate("/auth");
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  return <div className="text-red-500">Landing</div>;
};

export default Landing;
