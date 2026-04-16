import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AppLayout from "../components/AppLayout";
import { api } from "../services/api";

type FormValues = {
  title: string;
  description: string;
  category: "pothole" | "garbage" | "streetlight" | "drainage";
  ward: string;
  lat: string;
  lng: string;
  image: FileList;
};

export default function ReportIssuePage() {
  const navigate = useNavigate();
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const { register, handleSubmit, setValue } = useForm<FormValues>({
    defaultValues: {
      category: "pothole",
      ward: "Ward 1",
      lat: "",
      lng: "",
    },
  });

  const onImage = useMemo(
    () => (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      setPreview(url);
    },
    []
  );

  function useCurrentLocation() {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue("lat", String(position.coords.latitude));
        setValue("lng", String(position.coords.longitude));
      },
      () => {
        setMessage("Location access denied. You can enter lat/lng manually.");
      }
    );
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("description", values.description);
      formData.append("category", values.category);
      formData.append("ward", values.ward);
      formData.append("lat", values.lat);
      formData.append("lng", values.lng);
      if (values.image?.[0]) {
        formData.append("image", values.image[0]);
      }

      const { data } = await api.post("/complaints", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      navigate(`/track/${data.complaint._id}`);
    } catch {
      setMessage("Failed to submit complaint. Check all fields and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppLayout
      title="Report Civic Issue"
      subtitle="Share clear details so municipal teams can act fast"
      nav={[
        { label: "Dashboard", to: "/citizen" },
        { label: "Report Issue", to: "/report" },
      ]}
    >
      <form className="card form" onSubmit={handleSubmit(onSubmit)}>
        <label>Issue title</label>
        <input {...register("title", { required: true })} placeholder="Example: Streetlight not working near market" />

        <label>Description</label>
        <textarea
          {...register("description", { required: true })}
          rows={5}
          placeholder="Describe the issue with landmarks and urgency"
        />

        <label>Category</label>
        <select {...register("category")}>
          <option value="pothole">Pothole</option>
          <option value="garbage">Garbage</option>
          <option value="streetlight">Streetlight</option>
          <option value="drainage">Drainage</option>
        </select>

        <label>Ward</label>
        <input {...register("ward", { required: true })} />

        <div className="row">
          <div>
            <label>Latitude</label>
            <input {...register("lat", { required: true })} placeholder="12.9716" />
          </div>
          <div>
            <label>Longitude</label>
            <input {...register("lng", { required: true })} placeholder="77.5946" />
          </div>
        </div>

        <button type="button" className="secondary" onClick={useCurrentLocation}>
          Auto-capture location
        </button>

        <label>Issue image</label>
        <input type="file" accept="image/*" {...register("image")} onChange={onImage} />

        {preview ? <img src={preview} alt="Preview" className="preview" /> : null}

        {message ? <small className="error">{message}</small> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Complaint"}
        </button>
      </form>
    </AppLayout>
  );
}
