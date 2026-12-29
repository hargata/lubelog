using CarCareTracker.Filter;
using CarCareTracker.Helper;
using CarCareTracker.Models;
using Microsoft.AspNetCore.Mvc;

namespace CarCareTracker.Controllers
{
    public partial class VehicleController
    {
        [TypeFilter(typeof(CollaboratorFilter))]
        [HttpGet]
        public IActionResult GetPlanRecordsByVehicleId(int vehicleId)
        {
            var result = _planRecordDataAccess.GetPlanRecordsByVehicleId(vehicleId);
            return PartialView("Plan/_PlanRecords", result);
        }
        [HttpPost]
        public IActionResult SavePlanRecordToVehicleId(PlanRecordInput planRecord)
        {
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), planRecord.VehicleId, HouseholdPermission.Edit))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            if (planRecord.Id != default)
            {
                var existingRecord = _planRecordDataAccess.GetPlanRecordById(planRecord.Id);
                if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Edit))
                {
                    return Json(OperationResponse.Failed("Access Denied"));
                }
            }
            //populate createdDate
            if (planRecord.Id == default)
            {
                planRecord.DateCreated = DateTime.Now.ToString("G");
            }
            planRecord.DateModified = DateTime.Now.ToString("G");
            //move files from temp.
            planRecord.Files = planRecord.Files.Select(x => { return new UploadedFiles { Name = x.Name, Location = _fileHelper.MoveFileFromTemp(x.Location, "documents/") }; }).ToList();
            if (planRecord.Supplies.Any())
            {
                planRecord.RequisitionHistory.AddRange(RequisitionSupplyRecordsByUsage(planRecord.Supplies, DateTime.Parse(planRecord.DateCreated), planRecord.Description));
                if (planRecord.CopySuppliesAttachment)
                {
                    planRecord.Files.AddRange(GetSuppliesAttachments(planRecord.Supplies));
                }
            }
            if (planRecord.DeletedRequisitionHistory.Any())
            {
                planRecord.DeletedRequisitionHistory = ValidateDeletedSupplyUsage(planRecord.DeletedRequisitionHistory);
                _vehicleLogic.RestoreSupplyRecordsByUsage(planRecord.DeletedRequisitionHistory, planRecord.Description);
            }
            var result = _planRecordDataAccess.SavePlanRecordToVehicle(planRecord.ToPlanRecord());
            if (result)
            {
                _eventLogic.PublishEvent(GetUserID(), WebHookPayload.FromPlanRecord(planRecord.ToPlanRecord(), planRecord.Id == default ? "planrecord.add" : "planrecord.update", User.Identity?.Name ?? string.Empty));
            }
            return Json(OperationResponse.Conditional(result, string.Empty, StaticHelper.GenericErrorMessage));
        }
        [HttpPost]
        public IActionResult SavePlanRecordTemplateToVehicleId(PlanRecordInput planRecord)
        {
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), planRecord.VehicleId, HouseholdPermission.Edit))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            if (planRecord.Id != default)
            {
                var existingRecord = _planRecordTemplateDataAccess.GetPlanRecordTemplateById(planRecord.Id);
                if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Edit))
                {
                    return Json(OperationResponse.Failed("Access Denied"));
                }
            }
            //check if template name already taken.
            var existingRecordWithSameName = _planRecordTemplateDataAccess.GetPlanRecordTemplatesByVehicleId(planRecord.VehicleId).Any(x => x.Description.Trim() == planRecord.Description.Trim());
            if (planRecord.Id == default && existingRecordWithSameName)
            {
                return Json(OperationResponse.Failed("A template with that description already exists for this vehicle"));
            }
            planRecord.Files = planRecord.Files.Select(x => { return new UploadedFiles { Name = x.Name, Location = _fileHelper.MoveFileFromTemp(x.Location, "documents/") }; }).ToList();
            var result = _planRecordTemplateDataAccess.SavePlanRecordTemplateToVehicle(planRecord);
            return Json(OperationResponse.Conditional(result, string.Empty, StaticHelper.GenericErrorMessage));
        }
        [TypeFilter(typeof(CollaboratorFilter))]
        [HttpGet]
        public IActionResult GetPlanRecordTemplatesForVehicleId(int vehicleId)
        {
            var result = _planRecordTemplateDataAccess.GetPlanRecordTemplatesByVehicleId(vehicleId);
            return PartialView("Plan/_PlanRecordTemplateModal", result);
        }
        [HttpPost]
        public IActionResult DeletePlanRecordTemplateById(int planRecordTemplateId)
        {
            var existingRecord = _planRecordTemplateDataAccess.GetPlanRecordTemplateById(planRecordTemplateId);
            if (existingRecord.Id == default)
            {
                return Json(OperationResponse.Failed(StaticHelper.GenericErrorMessage));
            }
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Delete))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            var result = _planRecordTemplateDataAccess.DeletePlanRecordTemplateById(planRecordTemplateId);
            return Json(OperationResponse.Conditional(result, string.Empty, StaticHelper.GenericErrorMessage));
        }
        [HttpGet]
        public IActionResult OrderPlanSupplies(int planRecordTemplateId)
        {
            var existingRecord = _planRecordTemplateDataAccess.GetPlanRecordTemplateById(planRecordTemplateId);
            if (existingRecord.Id == default)
            {
                return Json(OperationResponse.Failed("Unable to find template"));
            }
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.View))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            if (existingRecord.Supplies.Any())
            {
                var suppliesToOrder = CheckSupplyRecordsAvailability(existingRecord.Supplies);
                return PartialView("Plan/_PlanOrderSupplies", suppliesToOrder);
            } 
            else
            {
                return Json(OperationResponse.Failed("Template has No Supplies"));
            }
        }
        [HttpPost]
        public IActionResult ConvertPlanRecordTemplateToPlanRecord(int planRecordTemplateId)
        {
            var existingRecord = _planRecordTemplateDataAccess.GetPlanRecordTemplateById(planRecordTemplateId);
            if (existingRecord.Id == default)
            {
                return Json(OperationResponse.Failed("Unable to find template"));
            }
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Edit))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            if (existingRecord.Supplies.Any())
            {
                //check if all supplies are available
                var supplyAvailability = CheckSupplyRecordsAvailability(existingRecord.Supplies);
                if (supplyAvailability.Any(x => x.Missing))
                {
                    return Json(OperationResponse.Failed("Missing Supplies, Please Delete This Template and Recreate It."));
                }
                else if (supplyAvailability.Any(x => x.Insufficient))
                {
                    return Json(OperationResponse.Failed("Insufficient Supplies"));
                }
            }
            if (existingRecord.HasReminder)
            {
                if (existingRecord.ReminderRecordId != default)
                {
                    //check if reminder still exists and is still recurring.
                    var existingReminder = _reminderRecordDataAccess.GetReminderRecordById(existingRecord.ReminderRecordId);
                    if (existingReminder is null || existingReminder.Id == default || !existingReminder.IsRecurring)
                    {
                        return Json(OperationResponse.Failed("Missing or Non-recurring Reminder, Please Delete This Template and Recreate It."));
                    }
                } 
                else if (existingRecord.ReminderRecordIds.Any())
                {
                    foreach(int reminderRecordId in existingRecord.ReminderRecordIds)
                    {
                        //check if reminder still exists and is still recurring.
                        var existingReminder = _reminderRecordDataAccess.GetReminderRecordById(reminderRecordId);
                        if (existingReminder is null || existingReminder.Id == default || !existingReminder.IsRecurring)
                        {
                            return Json(OperationResponse.Failed("Missing or Non-recurring Reminder, Please Delete This Template and Recreate It."));
                        }
                    }
                }
            }
            //populate createdDate
            existingRecord.DateCreated = DateTime.Now.ToString("G");
            existingRecord.DateModified = DateTime.Now.ToString("G");
            existingRecord.Id = default;
            if (existingRecord.Supplies.Any())
            {
                existingRecord.RequisitionHistory = RequisitionSupplyRecordsByUsage(existingRecord.Supplies, DateTime.Parse(existingRecord.DateCreated), existingRecord.Description);
                if (existingRecord.CopySuppliesAttachment)
                {
                    existingRecord.Files.AddRange(GetSuppliesAttachments(existingRecord.Supplies));
                }
            }
            var result = _planRecordDataAccess.SavePlanRecordToVehicle(existingRecord.ToPlanRecord());
            return Json(OperationResponse.Conditional(result, "Plan Record Added", StaticHelper.GenericErrorMessage));
        }
        [HttpPost]
        public IActionResult ConvertPlanRecordToPlanRecordTemplate(int planRecordId)
        {
            var existingRecord = _planRecordDataAccess.GetPlanRecordById(planRecordId);
            if (existingRecord.Id == default)
            {
                return Json(OperationResponse.Failed("Unable to find plan record"));
            }
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Edit))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            //check if template name already taken.
            var existingTemplateRecord = _planRecordTemplateDataAccess.GetPlanRecordTemplatesByVehicleId(existingRecord.VehicleId).Any(x => x.Description == existingRecord.Description);
            if (existingTemplateRecord)
            {
                return Json(OperationResponse.Failed("A template with that description already exists for this vehicle"));
            }
            var planRecordTemplate = new PlanRecordInput()
            {
                VehicleId = existingRecord.VehicleId,
                Description = existingRecord.Description,
                Notes = existingRecord.Notes,
                Files = existingRecord.Files,
                ImportMode = existingRecord.ImportMode,
                Priority = existingRecord.Priority,
                Progress = existingRecord.Progress,
                Cost = existingRecord.Cost,
                ExtraFields = existingRecord.ExtraFields
            };
            if (existingRecord.ReminderRecordId != default)
            {
                //check if reminder still exists and is still recurring.
                var existingReminder = _reminderRecordDataAccess.GetReminderRecordById(existingRecord.ReminderRecordId);
                if (existingReminder is null || existingReminder.Id == default || !existingReminder.IsRecurring)
                {
                    return Json(OperationResponse.Failed("Missing or Non-recurring Reminder, Unable to Create Template."));
                }
                planRecordTemplate.ReminderRecordId = existingRecord.ReminderRecordId;
            }
            else if (existingRecord.ReminderRecordIds.Any())
            {
                foreach (int reminderRecordId in existingRecord.ReminderRecordIds)
                {
                    //check if reminder still exists and is still recurring.
                    var existingReminder = _reminderRecordDataAccess.GetReminderRecordById(reminderRecordId);
                    if (existingReminder is null || existingReminder.Id == default || !existingReminder.IsRecurring)
                    {
                        return Json(OperationResponse.Failed("Missing or Non-recurring Reminder, Unable to Create Template."));
                    }
                    planRecordTemplate.ReminderRecordIds = existingRecord.ReminderRecordIds;
                }
            }
            if (existingRecord.RequisitionHistory.Any())
            {
                foreach(SupplyUsageHistory supplyUsageHistory in existingRecord.RequisitionHistory)
                {
                    //check if supply still exists.
                    if (supplyUsageHistory.Id != default)
                    {
                        planRecordTemplate.Supplies.Add(new SupplyUsage { SupplyId = supplyUsageHistory.Id, Quantity = supplyUsageHistory.Quantity });
                    }
                }
            }
            if (planRecordTemplate.Supplies.Any())
            {
                //check if all supplies are available
                var supplyAvailability = CheckSupplyRecordsAvailability(planRecordTemplate.Supplies);
                if (supplyAvailability.Any(x => x.Missing))
                {
                    return Json(OperationResponse.Failed("Missing Supplies, Unable to Create Template."));
                }
                else if (supplyAvailability.Any(x => x.Insufficient))
                {
                    return Json(OperationResponse.Failed("Insufficient Supplies"));
                }
            }
            var result = _planRecordTemplateDataAccess.SavePlanRecordTemplateToVehicle(planRecordTemplate);
            return Json(OperationResponse.Conditional(result, "Plan Record Template Created", StaticHelper.GenericErrorMessage));
        }
        [HttpGet]
        public IActionResult GetAddPlanRecordPartialView()
        {
            return PartialView("Plan/_PlanRecordModal", new PlanRecordInput() { ExtraFields = _extraFieldDataAccess.GetExtraFieldsById((int)ImportMode.PlanRecord).ExtraFields });
        }
        [HttpPost]
        public IActionResult GetAddPlanRecordPartialView(PlanRecordInput? planModel)
        {
            if (planModel is not null)
            {
                planModel.ExtraFields = _extraFieldDataAccess.GetExtraFieldsById((int)ImportMode.PlanRecord).ExtraFields;
                return PartialView("Plan/_PlanRecordModal", planModel);
            }
            return PartialView("Plan/_PlanRecordModal", new PlanRecordInput() { ExtraFields = _extraFieldDataAccess.GetExtraFieldsById((int)ImportMode.PlanRecord).ExtraFields });
        }
        [HttpPost]
        public IActionResult UpdatePlanRecordProgress(int planRecordId, PlanProgress planProgress, int odometer = 0)
        {
            if (planRecordId == default)
            {
                return Json(OperationResponse.Failed(StaticHelper.GenericErrorMessage));
            }
            var existingRecord = _planRecordDataAccess.GetPlanRecordById(planRecordId);
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Edit))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            existingRecord.Progress = planProgress;
            existingRecord.DateModified = DateTime.Now;
            var result = _planRecordDataAccess.SavePlanRecordToVehicle(existingRecord);
            if (planProgress == PlanProgress.Done)
            {
                int newRecordId = 0;
                //convert plan record to service/upgrade/repair record.
                if (existingRecord.ImportMode == ImportMode.ServiceRecord)
                {
                    var newRecord = new ServiceRecord()
                    {
                        VehicleId = existingRecord.VehicleId,
                        Date = DateTime.Now.Date,
                        Mileage = odometer,
                        Description = existingRecord.Description,
                        Cost = existingRecord.Cost,
                        Notes = existingRecord.Notes,
                        Files = existingRecord.Files,
                        RequisitionHistory = existingRecord.RequisitionHistory,
                        ExtraFields = existingRecord.ExtraFields
                    };
                    _serviceRecordDataAccess.SaveServiceRecordToVehicle(newRecord);
                    newRecordId = newRecord.Id;
                }
                else if (existingRecord.ImportMode == ImportMode.RepairRecord)
                {
                    var newRecord = new CollisionRecord()
                    {
                        VehicleId = existingRecord.VehicleId,
                        Date = DateTime.Now.Date,
                        Mileage = odometer,
                        Description = existingRecord.Description,
                        Cost = existingRecord.Cost,
                        Notes = existingRecord.Notes,
                        Files = existingRecord.Files,
                        RequisitionHistory = existingRecord.RequisitionHistory,
                        ExtraFields = existingRecord.ExtraFields
                    };
                    _collisionRecordDataAccess.SaveCollisionRecordToVehicle(newRecord);
                    newRecordId = newRecord.Id;
                }
                else if (existingRecord.ImportMode == ImportMode.UpgradeRecord)
                {
                    var newRecord = new UpgradeRecord()
                    {
                        VehicleId = existingRecord.VehicleId,
                        Date = DateTime.Now.Date,
                        Mileage = odometer,
                        Description = existingRecord.Description,
                        Cost = existingRecord.Cost,
                        Notes = existingRecord.Notes,
                        Files = existingRecord.Files,
                        RequisitionHistory = existingRecord.RequisitionHistory,
                        ExtraFields = existingRecord.ExtraFields
                    };
                    _upgradeRecordDataAccess.SaveUpgradeRecordToVehicle(newRecord);
                    newRecordId = newRecord.Id;
                }
                if (newRecordId != default && _config.GetUserConfig(User).EnableAutoOdometerInsert)
                {
                    _odometerLogic.AutoInsertOdometerRecord(new OdometerRecord
                    {
                        Date = DateTime.Now.Date,
                        VehicleId = existingRecord.VehicleId,
                        Mileage = odometer,
                        Notes = $"{_translator.Translate(_config.GetUserConfig(User).UserLanguage, StaticHelper.GetAutoInsertVerbiage(ImportMode.PlanRecord, false))}: {existingRecord.Description}",
                        ExtraFields = existingRecord.ExtraFields,
                        Files = StaticHelper.CreateAttachmentFromRecord(existingRecord.ImportMode, newRecordId, existingRecord.Description)
                    });
                }
                //push back any reminders
                if (existingRecord.ReminderRecordId != default)
                {
                    PushbackRecurringReminderRecordWithChecks(existingRecord.ReminderRecordId, DateTime.Now, odometer);
                }
                if (existingRecord.ReminderRecordIds.Any())
                {
                    foreach(int reminderRecordId in existingRecord.ReminderRecordIds)
                    {
                        PushbackRecurringReminderRecordWithChecks(reminderRecordId, DateTime.Now, odometer);
                    }
                }
            }
            if (result)
            {
                _eventLogic.PublishEvent(GetUserID(), WebHookPayload.FromPlanRecord(existingRecord, "planrecord.update", User.Identity?.Name ?? string.Empty));
            }
            return Json(OperationResponse.Conditional(result, string.Empty, StaticHelper.GenericErrorMessage));
        }
        [HttpGet]
        public IActionResult GetPlanRecordTemplateForEditById(int planRecordTemplateId)
        {
            var result = _planRecordTemplateDataAccess.GetPlanRecordTemplateById(planRecordTemplateId);
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), result.VehicleId, HouseholdPermission.View))
            {
                return Forbid();
            }
            return PartialView("Plan/_PlanRecordTemplateEditModal", result);
        }
        [HttpGet]
        public IActionResult GetPlanRecordForEditById(int planRecordId)
        {
            var result = _planRecordDataAccess.GetPlanRecordById(planRecordId);
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), result.VehicleId, HouseholdPermission.View))
            {
                return Forbid();
            }
            //convert to Input object.
            var convertedResult = new PlanRecordInput
            {
                Id = result.Id,
                Description = result.Description,
                DateCreated = result.DateCreated.ToString("G"),
                DateModified = result.DateModified.ToString("G"),
                ImportMode = result.ImportMode,
                Priority = result.Priority,
                Progress = result.Progress,
                Cost = result.Cost,
                Notes = result.Notes,
                VehicleId = result.VehicleId,
                Files = result.Files,
                RequisitionHistory = result.RequisitionHistory,
                ReminderRecordId = result.ReminderRecordId,
                ReminderRecordIds = result.ReminderRecordIds,
                ExtraFields = StaticHelper.AddExtraFields(result.ExtraFields, _extraFieldDataAccess.GetExtraFieldsById((int)ImportMode.PlanRecord).ExtraFields)
            };
            return PartialView("Plan/_PlanRecordModal", convertedResult);
        }
        [HttpPost]
        public IActionResult DeletePlanRecordById(int planRecordId)
        {
            var existingRecord = _planRecordDataAccess.GetPlanRecordById(planRecordId);
            //security check.
            if (!_userLogic.UserCanEditVehicle(GetUserID(), existingRecord.VehicleId, HouseholdPermission.Delete))
            {
                return Json(OperationResponse.Failed("Access Denied"));
            }
            //restore any requisitioned supplies if it has not been converted to other record types.
            if (existingRecord.RequisitionHistory.Any() && existingRecord.Progress != PlanProgress.Done)
            {
                _vehicleLogic.RestoreSupplyRecordsByUsage(existingRecord.RequisitionHistory, existingRecord.Description);
            }
            var result = _planRecordDataAccess.DeletePlanRecordById(existingRecord.Id);
            if (result)
            {
                _eventLogic.PublishEvent(GetUserID(), WebHookPayload.FromPlanRecord(existingRecord, "planrecord.delete", User.Identity?.Name ?? string.Empty));
            }
            return Json(OperationResponse.Conditional(result, string.Empty, StaticHelper.GenericErrorMessage));
        }
    }
}
