import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate } from "react-router";

import CardBox from "../../components/shared/CardBox";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";

// =========================================================
// TYPES
// =========================================================

type WarrantyStatus = "In Warranty" | "Expiring Soon" | "Expired" | "Unknown";

type StatusFilter = "All" | Exclude<WarrantyStatus, "Unknown">;

interface SerialRecord {
  id: number;
  serial: string;
  product: string;
  customer: {
    name: string;
    phone: string;
    email: string;
  };
  deliveryRef: string;
  orderRef: string;
  deliveredAt: string | null;
  warrantyMonths: number;
  warrantyEndsAt: string | null;
  daysLeft: number | null;
  status: WarrantyStatus;
}

interface WarrantyResponse {
  serials: SerialRecord[];
  total: number;
  page: number;
  limit: number;
  counts: Record<StatusFilter, number>;
  truncated: boolean;
}

const PAGE_SIZE = 20;

const STATUS_FILTERS: StatusFilter[] = [
  "All",
  "In Warranty",
  "Expiring Soon",
  "Expired",
];

const EMPTY_COUNTS: Record<StatusFilter, number> = {
  All: 0,
  "In Warranty": 0,
  "Expiring Soon": 0,
  Expired: 0,
};

// =========================================================
// HELPERS
// =========================================================

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const getStatusClass = (status: WarrantyStatus): string => {
  switch (status) {
    case "In Warranty":
      return "bg-green-100 text-green-700";
    case "Expiring Soon":
      return "bg-yellow-100 text-yellow-700";
    case "Expired":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const describeDaysLeft = (record: SerialRecord): string => {
  if (record.daysLeft === null) return "";
  if (record.daysLeft < 0) {
    return `Expired ${Math.abs(record.daysLeft)} days ago`;
  }
  if (record.daysLeft === 0) return "Expires today";
  return `${record.daysLeft} days left`;
};

// =========================================================
// COMPONENT
// =========================================================

const Warranty = () => {
  const navigate = useNavigate();

  const [records, setRecords] = useState<SerialRecord[]>([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [total, setTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [page, setPage] = useState(1);

  // Search runs 400ms after the admin stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // =========================================================
  // FETCH
  // =========================================================

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) {
      toast.error("Admin authentication required");
      navigate("/login");
      return;
    }

    let cancelled = false;

    const fetchWarranty = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get<WarrantyResponse>(
          `${import.meta.env.VITE_API_URL}/api/admin/warranty`,
          {
            headers: { Authorization: `Bearer ${token}` },
            params: {
              search: search || undefined,
              status: statusFilter === "All" ? undefined : statusFilter,
              page,
              limit: PAGE_SIZE,
            },
          }
        );

        if (cancelled) return;
        setRecords(response.data.serials || []);
        setCounts({ ...EMPTY_COUNTS, ...response.data.counts });
        setTotal(response.data.total || 0);
        setTruncated(Boolean(response.data.truncated));
      } catch (err) {
        if (cancelled || axios.isCancel(err)) return;
        console.error("Fetch warranty error:", err);
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message
          : "";
        setRecords([]);
        setError(message || "Failed to load warranty data from Odoo");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchWarranty();
    return () => {
      cancelled = true;
    };
  }, [search, statusFilter, page, navigate]);

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div>
      {/* PAGE HEADER */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Warranty</h2>
        <p className="mt-1 text-sm text-gray-500">
          Serial numbers dispatched in Odoo and their warranty status
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => {
              setStatusFilter(status);
              setPage(1);
            }}
            className={`rounded-lg border bg-white p-4 text-left transition hover:shadow-sm ${
              statusFilter === status
                ? "border-primary ring-1 ring-primary"
                : "border-gray-200"
            }`}
          >
            <p className="text-xs font-medium text-gray-500">
              {status === "All" ? "Total Serials" : status}
            </p>
            <p className="mt-1 text-2xl font-semibold text-gray-800">
              {counts[status]}
            </p>
          </button>
        ))}
      </div>

      <CardBox>
        {/* CARD HEADER */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h5 className="text-lg font-semibold">Serial Number List</h5>
            <p className="text-sm text-gray-500">
              Warranty starts on the delivery date
            </p>
          </div>

          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search serial, product, customer, order"
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary sm:w-80"
          />
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {truncated && !error && (
          <div className="mb-5 rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
            Showing the most recent serials only. Search to find older ones.
          </div>
        )}

        {/* TABLE */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Serial Number</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Delivered</TableHead>
              <TableHead>Warranty Ends</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-gray-500">
                  Loading serial numbers from Odoo...
                </TableCell>
              </TableRow>
            ) : records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-gray-500">
                  {error
                    ? "No data"
                    : search || statusFilter !== "All"
                      ? "No serial numbers match this filter"
                      : "No delivered serial numbers found in Odoo"}
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={record.id}>
                  {/* SERIAL */}
                  <TableCell>
                    <p className="font-mono font-medium text-gray-800">
                      {record.serial}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {record.orderRef || record.deliveryRef || "-"}
                    </p>
                  </TableCell>

                  {/* PRODUCT */}
                  <TableCell>
                    <p className="font-medium text-gray-800">{record.product}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {record.warrantyMonths} months warranty
                    </p>
                  </TableCell>

                  {/* CUSTOMER */}
                  <TableCell>
                    <p className="font-medium text-gray-800">
                      {record.customer.name || "Unknown"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {record.customer.phone || record.customer.email || "-"}
                    </p>
                  </TableCell>

                  {/* DELIVERED */}
                  <TableCell className="whitespace-nowrap text-gray-700">
                    {formatDate(record.deliveredAt)}
                  </TableCell>

                  {/* WARRANTY END */}
                  <TableCell className="whitespace-nowrap">
                    <p className="text-gray-700">{formatDate(record.warrantyEndsAt)}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {describeDaysLeft(record)}
                    </p>
                  </TableCell>

                  {/* STATUS */}
                  <TableCell>
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                        record.status
                      )}`}
                    >
                      {record.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* PAGINATION */}
        {!loading && total > 0 && (
          <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
            <p>
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, total)} of {total}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-gray-200 px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-gray-200 px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </CardBox>
    </div>
  );
};

export default Warranty;
