import React from 'react';
import {
  Check,
  Cpu,
  Factory as FactoryIcon,
  Layers,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Factory,
  FactoryCapability,
  FactoryInfrastructure,
  FactoryMachinery,
} from '../../types';
import {
  EXPORT_COUNTRY_OPTIONS,
  MACHINE_CATEGORIES,
  PRODUCTION_SECTORS,
  compressImageFile,
} from '../../lib/factoryConstants';
import { ApiClient } from '../../lib/api';

interface ProductionStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
}

export const WizardStepProduction: React.FC<ProductionStepProps> = ({ factory, onChange }) => {
  const addCapability = () => {
    const newCap: FactoryCapability = {
      id: `cap-${Date.now()}`,
      factoryId: factory.id,
      productCategory: '',
      sectorType: 'Knit',
      monthlyCapacity: 100000,
      capacityUnit: 'pcs',
      minimumOrderQuantity: 2000,
      leadTimeDays: 45,
      productionLines: factory.productionLines || 8,
      workersAssigned: Math.min(factory.totalWorkers || 250, 250),
      machinesAssigned: 120,
      workingShifts: factory.workingShifts || 1,
      exportCountries: factory.exportCountries || ['EU / Germany'],
      sampleDevelopment: true,
      customManufacturing: true,
    };
    onChange({ capabilities: [...factory.capabilities, newCap] });
  };

  const updateCap = (id: string, patch: Partial<FactoryCapability>) => {
    onChange({
      capabilities: factory.capabilities.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeCap = (id: string) => {
    onChange({ capabilities: factory.capabilities.filter((c) => c.id !== id) });
  };

  const toggleFactoryExportCountry = (country: string) => {
    const current = factory.exportCountries || [];
    const next = current.includes(country)
      ? current.filter((c) => c !== country)
      : [...current, country];
    onChange({ exportCountries: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Production Capabilities & Export Profile</h2>
          <p className="text-xs text-gray-500 mt-1">
            Specify product lines, garment categories, shifts, export destinations, and sample/custom capabilities.
          </p>
        </div>

        <button
          type="button"
          onClick={addCapability}
          className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4 text-lime-accent" />
          <span>Add Product Category</span>
        </button>
      </div>

      {/* Facility-level production overview */}
      <div className="p-5 rounded-2xl bg-surface-muted border border-gray-200 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Total Production Lines</label>
            <input
              type="number"
              min={1}
              value={factory.productionLines || ''}
              onChange={(e) => onChange({ productionLines: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="e.g. 16"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Working Shifts / Day</label>
            <select
              value={factory.workingShifts || 1}
              onChange={(e) => onChange({ workingShifts: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
            >
              <option value={1}>1 Shift (8 hrs)</option>
              <option value={2}>2 Shifts (16 hrs)</option>
              <option value={3}>3 Shifts (24 hrs continuous)</option>
            </select>
          </div>

          <label className="p-3 rounded-xl bg-white border border-gray-200 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(factory.sampleDevelopment)}
              onChange={(e) => onChange({ sampleDevelopment: e.target.checked })}
              className="rounded text-rmg-800"
            />
            <div>
              <span className="font-bold text-gray-900 block">Sample Development</span>
              <span className="text-[10px] text-gray-500">In-house R&amp;D &amp; proto room</span>
            </div>
          </label>

          <label className="p-3 rounded-xl bg-white border border-gray-200 flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(factory.customManufacturing)}
              onChange={(e) => onChange({ customManufacturing: e.target.checked })}
              className="rounded text-rmg-800"
            />
            <div>
              <span className="font-bold text-gray-900 block">OEM / Custom ODM</span>
              <span className="text-[10px] text-gray-500">Tech-pack &amp; private label</span>
            </div>
          </label>
        </div>

        <div>
          <label className="block font-bold text-gray-700 mb-2">Main Export Countries / Markets</label>
          <div className="flex flex-wrap gap-2">
            {EXPORT_COUNTRY_OPTIONS.map((country) => {
              const active = (factory.exportCountries || []).includes(country);
              return (
                <button
                  type="button"
                  key={country}
                  onClick={() => toggleFactoryExportCountry(country)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors inline-flex items-center gap-1 ${
                    active
                      ? 'bg-rmg-900 text-white border-rmg-900'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-rmg-600'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-lime-accent" />}
                  <span>{country}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Product Category Cards */}
      {factory.capabilities.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border-2 border-dashed border-gray-300 bg-surface-muted">
          <Layers className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-gray-800">No production categories added yet</p>
          <p className="text-xs text-gray-500 mt-1">Click &quot;Add Product Category&quot; to list your capacities and MOQs.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {factory.capabilities.map((cap, idx) => (
            <div key={cap.id} className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                <span className="font-extrabold text-sm text-rmg-900">
                  Product Line #{idx + 1} {cap.productCategory ? `— ${cap.productCategory}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => removeCap(cap.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Product Category Name *</label>
                  <input
                    type="text"
                    required
                    value={cap.productCategory}
                    onChange={(e) => updateCap(cap.id, { productCategory: e.target.value })}
                    placeholder="e.g. Organic Cotton Crewneck T-Shirts / 5-Pocket Stretch Denim"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Process / Sector</label>
                  <select
                    value={cap.sectorType || 'Knit'}
                    onChange={(e) => updateCap(cap.id, { sectorType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                  >
                    {PRODUCTION_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Monthly Capacity *</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      value={cap.monthlyCapacity}
                      onChange={(e) => updateCap(cap.id, { monthlyCapacity: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                    <select
                      value={cap.capacityUnit}
                      onChange={(e) => updateCap(cap.id, { capacityUnit: e.target.value })}
                      className="w-24 px-2 py-2 rounded-xl border border-gray-200 bg-white"
                    >
                      <option value="pcs">pcs</option>
                      <option value="dozens">dozens</option>
                      <option value="kg">kg</option>
                      <option value="yards">yards</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Minimum Order (MOQ) *</label>
                  <input
                    type="number"
                    min={1}
                    value={cap.minimumOrderQuantity}
                    onChange={(e) => updateCap(cap.id, { minimumOrderQuantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Lead Time (Days) *</label>
                  <input
                    type="number"
                    min={1}
                    value={cap.leadTimeDays}
                    onChange={(e) => updateCap(cap.id, { leadTimeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Lines Assigned</label>
                  <input
                    type="number"
                    min={1}
                    value={cap.productionLines || ''}
                    onChange={(e) => updateCap(cap.id, { productionLines: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 6"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Workers Assigned</label>
                  <input
                    type="number"
                    min={1}
                    value={cap.workersAssigned || ''}
                    onChange={(e) => updateCap(cap.id, { workersAssigned: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 320"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Machines Assigned</label>
                  <input
                    type="number"
                    min={1}
                    value={cap.machinesAssigned || ''}
                    onChange={(e) => updateCap(cap.id, { machinesAssigned: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 180"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface MachineryStepProps {
  factory: Factory;
  onChange: (patch: Partial<Factory>) => void;
  onUploadNotify: (msg: string, isError?: boolean) => void;
  currentUserId?: string;
}

export const WizardStepMachineryInfra: React.FC<MachineryStepProps> = ({
  factory,
  onChange,
  onUploadNotify,
  currentUserId,
}) => {
  const infra: FactoryInfrastructure = factory.infrastructure || {
    factoryId: factory.id,
    floorAreaSqft: factory.buildingAreaSqft || 85000,
    warehouseFacilities: true,
    warehouseDetails: '',
    generatorBackup: true,
    generatorCapacity: '',
    fireSafetySystem: true,
    fireSafetyDetails: '',
    etpFacility: false,
    etpCapacity: '',
    wasteManagement: true,
    wasteDetails: '',
    medicalFacilities: true,
    canteenFacilities: true,
    workerSafetyFacilities: '',
  };

  const updateInfra = (patch: Partial<FactoryInfrastructure>) => {
    onChange({ infrastructure: { ...infra, ...patch, factoryId: factory.id } });
  };

  const addMachine = () => {
    const newMachine: FactoryMachinery = {
      id: `mac-${Date.now()}`,
      factoryId: factory.id,
      machineType: '',
      category: 'Sewing',
      brand: '',
      model: '',
      brandModel: '',
      quantity: 20,
      countryOfOrigin: 'Japan',
      installationYear: new Date().getFullYear() - 2,
      operationalStatus: 'Operational',
      description: '',
    };
    onChange({ machinery: [...factory.machinery, newMachine] });
  };

  const updateMachine = (id: string, patch: Partial<FactoryMachinery>) => {
    onChange({
      machinery: factory.machinery.map((m) => {
        if (m.id !== id) return m;
        const next = { ...m, ...patch };
        next.brandModel = [next.brand, next.model].filter(Boolean).join(' ') || next.brandModel;
        return next;
      }),
    });
  };

  const removeMachine = (id: string) => {
    onChange({ machinery: factory.machinery.filter((m) => m.id !== id) });
  };

  const handleMachinePhoto = async (machineId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const img = await compressImageFile(file, 1200, 0.82);
      let photoUrl = img.previewUrl;
      let photoFileId: string | undefined;
      try {
        const uploaded = await ApiClient.uploadFile({
          filename: file.name,
          mimeType: img.mimeType,
          dataBase64: img.dataBase64,
          purpose: 'machinery_photo',
          isPrivate: false,
          factoryId: factory.id,
          userId: currentUserId,
        });
        photoUrl = uploaded.url;
        photoFileId = uploaded.id;
      } catch {
        // offline fallback
      }
      updateMachine(machineId, { photoUrl, photoFileId });
      onUploadNotify(`Uploaded machinery photo "${file.name}".`);
    } catch (err: any) {
      onUploadNotify(err?.message || 'Failed to upload machine photo.', true);
    }
  };

  return (
    <div className="space-y-8">
      {/* Machinery Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900">Machinery &amp; Equipment Inventory</h2>
            <p className="text-xs text-gray-500 mt-1">
              Add unlimited sewing, knitting, cutting, washing, laser, or testing machines with origin and photos.
            </p>
          </div>

          <button
            type="button"
            onClick={addMachine}
            className="px-4 py-2.5 rounded-xl bg-rmg-900 hover:bg-rmg-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4 text-lime-accent" />
            <span>Add Machine Record</span>
          </button>
        </div>

        {factory.machinery.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border-2 border-dashed border-gray-300 bg-surface-muted">
            <Cpu className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-gray-800">No machinery records yet</p>
            <p className="text-xs text-gray-500 mt-1">Click &quot;Add Machine Record&quot; to list your production equipment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {factory.machinery.map((m, idx) => (
              <div key={m.id} className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm space-y-4 text-xs">
                <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                  <span className="font-extrabold text-sm text-rmg-900">
                    Machine #{idx + 1} {m.machineType ? `— ${m.machineType}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeMachine(m.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Machine Name *</label>
                    <input
                      type="text"
                      required
                      value={m.machineType}
                      onChange={(e) => updateMachine(m.id, { machineType: e.target.value })}
                      placeholder="e.g. High-Speed Single Needle Lockstitch"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Machine Category</label>
                    <select
                      value={m.category || 'Sewing'}
                      onChange={(e) => updateMachine(m.id, { category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                    >
                      {MACHINE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Quantity *</label>
                    <input
                      type="number"
                      min={1}
                      value={m.quantity}
                      onChange={(e) => updateMachine(m.id, { quantity: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Brand</label>
                    <input
                      type="text"
                      value={m.brand || ''}
                      onChange={(e) => updateMachine(m.id, { brand: e.target.value })}
                      placeholder="e.g. Juki / Brother / Shima Seiki"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Model</label>
                    <input
                      type="text"
                      value={m.model || m.brandModel || ''}
                      onChange={(e) => updateMachine(m.id, { model: e.target.value })}
                      placeholder="e.g. DDL-9000C"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Country of Origin</label>
                    <input
                      type="text"
                      value={m.countryOfOrigin || ''}
                      onChange={(e) => updateMachine(m.id, { countryOfOrigin: e.target.value })}
                      placeholder="e.g. Japan / Germany / Italy"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Year of Installation</label>
                    <input
                      type="number"
                      min={1980}
                      max={new Date().getFullYear()}
                      value={m.installationYear || ''}
                      onChange={(e) => updateMachine(m.id, { installationYear: e.target.value ? Number(e.target.value) : undefined })}
                      placeholder="e.g. 2023"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Operational Status</label>
                    <select
                      value={m.operationalStatus}
                      onChange={(e) => updateMachine(m.id, { operationalStatus: e.target.value as FactoryMachinery['operationalStatus'] })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
                    >
                      <option value="Operational">Operational</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Standby">Standby</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Machine Photo</label>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-2 rounded-xl border border-gray-200 bg-surface-muted hover:border-rmg-700 cursor-pointer font-semibold inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-rmg-800" />
                        <span>{m.photoUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => handleMachinePhoto(m.id, e.target.files?.[0])}
                        />
                      </label>
                      {m.photoUrl && (
                        <img src={m.photoUrl} alt={m.machineType} className="w-9 h-9 rounded-lg object-cover border border-gray-200" />
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Additional Description</label>
                  <input
                    type="text"
                    value={m.description || m.notes || ''}
                    onChange={(e) => updateMachine(m.id, { description: e.target.value, notes: e.target.value })}
                    placeholder="Direct-drive servo motor, automated thread trimmer, gauge specs, etc."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Infrastructure Section */}
      <div className="p-6 rounded-2xl bg-surface-muted border border-gray-200 space-y-5 text-xs">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-700" />
          <div>
            <h3 className="text-base font-extrabold text-gray-900">Factory Infrastructure &amp; Worker Safety</h3>
            <p className="text-[11px] text-gray-500">Document utilities, environmental systems (ETP), fire safety, and welfare facilities.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-gray-700 mb-1">Factory Floor Area (sq. ft)</label>
            <input
              type="number"
              min={0}
              value={infra.floorAreaSqft || ''}
              onChange={(e) => updateInfra({ floorAreaSqft: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="e.g. 120000"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">Worker Safety &amp; Welfare Highlights</label>
            <input
              type="text"
              value={infra.workerSafetyFacilities || ''}
              onChange={(e) => updateInfra({ workerSafetyFacilities: e.target.value })}
              placeholder="e.g. Childcare crèche, PPE stations, ergonomic seating, shuttle bus"
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.warehouseFacilities}
                onChange={(e) => updateInfra({ warehouseFacilities: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>Warehouse &amp; Bonded Storage Facilities</span>
            </label>
            {infra.warehouseFacilities && (
              <input
                type="text"
                value={infra.warehouseDetails || ''}
                onChange={(e) => updateInfra({ warehouseDetails: e.target.value })}
                placeholder="Capacity / pallet racking / fabric inspection zone"
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
              />
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.generatorBackup}
                onChange={(e) => updateInfra({ generatorBackup: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>Generator / Power Backup &amp; Solar</span>
            </label>
            {infra.generatorBackup && (
              <input
                type="text"
                value={infra.generatorCapacity || ''}
                onChange={(e) => updateInfra({ generatorCapacity: e.target.value })}
                placeholder="e.g. 2x 1500 KVA Gas Generators + 600 kWp Rooftop Solar"
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
              />
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.fireSafetySystem}
                onChange={(e) => updateInfra({ fireSafetySystem: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>Fire Safety System (Hydrants / Sprinklers)</span>
            </label>
            {infra.fireSafetySystem && (
              <input
                type="text"
                value={infra.fireSafetyDetails || ''}
                onChange={(e) => updateInfra({ fireSafetyDetails: e.target.value })}
                placeholder="e.g. UL-listed fire pump, addressable smoke detectors, fire doors"
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
              />
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.etpFacility}
                onChange={(e) => updateInfra({ etpFacility: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>ETP Facility (Effluent Treatment / ZLD)</span>
            </label>
            {infra.etpFacility && (
              <input
                type="text"
                value={infra.etpCapacity || ''}
                onChange={(e) => updateInfra({ etpCapacity: e.target.value })}
                placeholder="e.g. Biological ETP + ZLD 120 m³/hr"
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
              />
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-gray-200 space-y-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.wasteManagement}
                onChange={(e) => updateInfra({ wasteManagement: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>Waste Management &amp; Jhut Recycling</span>
            </label>
            {infra.wasteManagement && (
              <input
                type="text"
                value={infra.wasteDetails || ''}
                onChange={(e) => updateInfra({ wasteDetails: e.target.value })}
                placeholder="e.g. Segregated cotton scrap recycling & hazardous chemical containment"
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px]"
              />
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-gray-200 flex flex-col justify-center gap-2">
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.medicalFacilities}
                onChange={(e) => updateInfra({ medicalFacilities: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>On-Site Medical Room &amp; Full-Time Doctor/Nurse</span>
            </label>
            <label className="flex items-center gap-2 font-bold text-gray-900 cursor-pointer">
              <input
                type="checkbox"
                checked={infra.canteenFacilities}
                onChange={(e) => updateInfra({ canteenFacilities: e.target.checked })}
                className="rounded text-rmg-800"
              />
              <span>Hygienic Dining &amp; Canteen Facilities</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
