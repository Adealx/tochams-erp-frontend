
import api from "./api";

// GET ALL INVOICES
export const getInvoices = async () => {
    const response = await api.get("/invoices/");
    return response.data;
};

// GET SINGLE INVOICE
export const getInvoice = async (id: number) => {
    const response = await api.get(`/invoices/${id}/detail/`);
    return response.data;
};

// CREATE INVOICE
export const createInvoice = async (
    invoice: {
        customer: string | number;
        due_date: string;
        items: {
            product: string | number;
            quantity: number;
            discount: number;
            vat: number;
        }[];
    }
) => {
    const response = await api.post("/invoices/", invoice);
    return response.data;
};

// DOWNLOAD INVOICE PDF
export const downloadInvoicePDF = async (id: number) => {
    const response = await api.get(
        `/invoices/${id}/pdf/`,
        {
            responseType: "blob",
        }
    );

    const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
    });

    const url = window.URL.createObjectURL(pdfBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `Invoice-${id}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
    }, 1000);
};
