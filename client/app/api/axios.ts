import axios, { AxiosError } from "axios";
const BASE_URL = "http://localhost:5000/api/v1";

export default axios.create({
    baseURL: BASE_URL
});

export const isAxiosError = (error: unknown): error is AxiosError => {
    return (error as AxiosError).isAxiosError !== undefined;
}