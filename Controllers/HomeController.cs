using CarCareTracker.External.Interfaces;
using CarCareTracker.Helper;
using CarCareTracker.Logic;
using CarCareTracker.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Diagnostics;
using System.Globalization;
using System.Security.Claims;
using System.Text.Json;

namespace CarCareTracker.Controllers
{
    [Authorize]
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        private readonly IVehicleDataAccess _dataAccess;
        private readonly IUserLogic _userLogic;
        private readonly ILoginLogic _loginLogic;
        private readonly IVehicleLogic _vehicleLogic;
        private readonly INotificationLogic _notificationLogic;
        private readonly IFileHelper _fileHelper;
        private readonly IConfigHelper _config;
        private readonly IExtraFieldDataAccess _extraFieldDataAccess;
        private readonly IReminderRecordDataAccess _reminderRecordDataAccess;
        private readonly IReminderHelper _reminderHelper;
        private readonly ITranslationHelper _translationHelper;
        private readonly IMailHelper _mailHelper;
        private readonly IHttpClientFactory _httpClientFactory;
        public HomeController(ILogger<HomeController> logger,
            IVehicleDataAccess dataAccess,
            IUserLogic userLogic,
            ILoginLogic loginLogic,
            IVehicleLogic vehicleLogic,
            INotificationLogic notificationLogic,
            IConfigHelper configuration,
            IFileHelper fileHelper,
            IExtraFieldDataAccess extraFieldDataAccess,
            IReminderRecordDataAccess reminderRecordDataAccess,
            IReminderHelper reminderHelper,
            ITranslationHelper translationHelper,
            IMailHelper mailHelper,
            IHttpClientFactory httpClientFactory)
        {
            _logger = logger;
            _dataAccess = dataAccess;
            _config = configuration;
            _userLogic = userLogic;
            _notificationLogic = notificationLogic;
            _fileHelper = fileHelper;
            _extraFieldDataAccess = extraFieldDataAccess;
            _reminderRecordDataAccess = reminderRecordDataAccess;
            _reminderHelper = reminderHelper;
            _loginLogic = loginLogic;
            _vehicleLogic = vehicleLogic;
            _translationHelper = translationHelper;
            _mailHelper = mailHelper;
            _httpClientFactory = httpClientFactory;
        }
        private int GetUserID()
        {
            return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty);
        }
        public IActionResult Index()
        {
            return View();
        }
        public IActionResult Garage()
        {
            var vehiclesStored = _dataAccess.GetVehicles();
            if (!User.IsInRole(nameof(UserData.IsRootUser)))
            {
                vehiclesStored = _userLogic.FilterUserVehicles(vehiclesStored, GetUserID());
            }
            var userConfig = _config.GetUserConfig(User);
            var hiddenVehicles = userConfig.HiddenVehicles ?? new List<int>();
            var vehicleOrder = userConfig.VehicleOrder ?? new List<int>();
            ViewData["HiddenVehicleCount"] = vehiclesStored.Count(x => hiddenVehicles.Contains(x.Id));
            if (hiddenVehicles.Any())
            {
                vehiclesStored.RemoveAll(x => hiddenVehicles.Contains(x.Id));
            }
            if (vehicleOrder.Any())
            {
                vehiclesStored = vehiclesStored
                    .OrderBy(v =>
                    {
                        var idx = vehicleOrder.IndexOf(v.Id);
                        return idx == -1 ? int.MaxValue : idx;
                    })
                    .ThenBy(v => v.Id)
                    .ToList();
            }
            var vehicleViewModels = vehiclesStored.Select(x =>
            {
                var vehicleVM = new VehicleViewModel
                {
                    Id = x.Id,
                    ImageLocation = x.ImageLocation,
                    Year = x.Year,
                    Make = x.Make,
                    Model = x.Model,
                    LicensePlate = x.LicensePlate,
                    SoldDate = x.SoldDate,
                    IsElectric = x.IsElectric,
                    IsDiesel = x.IsDiesel,
                    UseHours = x.UseHours,
                    OdometerOptional = x.OdometerOptional,
                    ExtraFields = x.ExtraFields,
                    Tags = x.Tags,
                    DashboardMetrics = x.DashboardMetrics,
                    VehicleIdentifier = x.VehicleIdentifier
                };
                //dashboard metrics
                if (x.DashboardMetrics.Any())
                {
                    var vehicleRecords = _vehicleLogic.GetVehicleRecords(x.Id);
                    var distanceUnit = x.UseHours ? "h" : userConfig.UseMPG ? "mi." : "km";
                    if (vehicleVM.DashboardMetrics.Contains(DashboardMetric.Default))
                    {
                        vehicleVM.LastReportedMileage = _vehicleLogic.GetMaxMileage(vehicleRecords);
                        vehicleVM.HasReminders = _vehicleLogic.GetVehicleHasUrgentOrPastDueReminders(x.Id, vehicleVM.LastReportedMileage);
                    }
                    if (vehicleVM.DashboardMetrics.Contains(DashboardMetric.CostPerMile))
                    {
                        var vehicleTotalCost = _vehicleLogic.GetVehicleTotalCost(vehicleRecords);
                        var maxMileage = _vehicleLogic.GetMaxMileage(vehicleRecords);
                        var minMileage = _vehicleLogic.GetMinMileage(vehicleRecords);
                        var totalDistance = maxMileage - minMileage;
                        vehicleVM.CostPerMile = totalDistance != default ? vehicleTotalCost / totalDistance : 0.00M;
                        vehicleVM.DistanceUnit = distanceUnit;
                    }
                    if (vehicleVM.DashboardMetrics.Contains(DashboardMetric.TotalCost))
                    {
                        vehicleVM.TotalCost = _vehicleLogic.GetVehicleTotalCost(vehicleRecords);
                    }
                }
                return vehicleVM;
            }).ToList();
            return PartialView("_GarageDisplay", vehicleViewModels);
        }
        public IActionResult Calendar()
        {
            var vehiclesStored = _dataAccess.GetVehicles();
            if (!User.IsInRole(nameof(UserData.IsRootUser)))
            {
                vehiclesStored = _userLogic.FilterUserVehicles(vehiclesStored, GetUserID());
            }
            var reminders = _vehicleLogic.GetReminders(vehiclesStored, true);
            return PartialView("_Calendar", reminders);
        }
        public IActionResult ViewCalendarReminder(int reminderId)
        {
            var reminder = _reminderRecordDataAccess.GetReminderRecordById(reminderId);
            var reminderUrgency = _reminderHelper.GetReminderRecordViewModels(new List<ReminderRecord> { reminder }, 0, DateTime.Now).FirstOrDefault();
            return PartialView("_ReminderRecordCalendarModal", reminderUrgency);
        }
        public async Task<IActionResult> Settings()
        {
            var userConfig = _config.GetUserConfig(User);
            var languages = _fileHelper.GetLanguages();
            var viewModel = new SettingsViewModel
            {
                UserConfig = userConfig,
                UILanguages = languages
            };
            return PartialView("_Settings", viewModel);
        }
        public async Task<IActionResult> Sponsors()
        {
            try
            {
                var httpClient = _httpClientFactory.CreateClient();
                var sponsorsData = await httpClient.GetFromJsonAsync<Sponsors>(StaticHelper.SponsorsPath) ?? new Sponsors();
                return PartialView("_Sponsors", sponsorsData);
            }
            catch (Exception ex)
            {
                _logger.LogError($"Unable to retrieve sponsors: {ex.Message}");
                return PartialView("_Sponsors", new Sponsors());
            }
        }
        [HttpPost]
        public IActionResult WriteToSettings(UserConfig userConfig)
        {
            //retrieve existing userConfig.
            var existingConfig = _config.GetUserConfig(User);
            //copy over stuff that persists
            userConfig.UserColumnPreferences = existingConfig.UserColumnPreferences;
            userConfig.HiddenVehicles = existingConfig.HiddenVehicles;
            userConfig.VehicleOrder = existingConfig.VehicleOrder;
            var result = _config.SaveUserConfig(User, userConfig);
            return Json(result);
        }
        [HttpGet]
        public IActionResult GetGarageConfigModal()
        {
            var vehiclesStored = _dataAccess.GetVehicles();
            if (!User.IsInRole(nameof(UserData.IsRootUser)))
            {
                vehiclesStored = _userLogic.FilterUserVehicles(vehiclesStored, GetUserID());
            }
            var userConfig = _config.GetUserConfig(User);
            var vehicleOrder = userConfig.VehicleOrder ?? new List<int>();
            if (vehicleOrder.Any())
            {
                vehiclesStored = vehiclesStored
                    .OrderBy(v =>
                    {
                        var idx = vehicleOrder.IndexOf(v.Id);
                        return idx == -1 ? int.MaxValue : idx;
                    })
                    .ThenBy(v => v.Id)
                    .ToList();
            }
            return PartialView("_GarageConfigModal", vehiclesStored);
        }
        [HttpPost]
        public IActionResult SaveGarageConfig(List<int> hiddenVehicles, List<int> vehicleOrder)
        {
            var existingConfig = _config.GetUserConfig(User);
            existingConfig.HiddenVehicles = hiddenVehicles ?? new List<int>();
            existingConfig.VehicleOrder = vehicleOrder ?? new List<int>();
            var result = _config.SaveUserConfig(User, existingConfig);
            return Json(result);
        }
        [HttpPost]
        public IActionResult HideVehicles(List<int> vehicleIds)
        {
            if (vehicleIds == null || !vehicleIds.Any())
            {
                return Json(false);
            }
            var existingConfig = _config.GetUserConfig(User);
            existingConfig.HiddenVehicles ??= new List<int>();
            foreach (var vehicleId in vehicleIds)
            {
                if (!existingConfig.HiddenVehicles.Contains(vehicleId))
                {
                    existingConfig.HiddenVehicles.Add(vehicleId);
                }
            }
            var result = _config.SaveUserConfig(User, existingConfig);
            return Json(result);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public IActionResult GetExtraFieldsModal(int importMode = 0)
        {
            var recordExtraFields = _extraFieldDataAccess.GetExtraFieldsById(importMode);
            if (recordExtraFields.Id != importMode)
            {
                recordExtraFields.Id = importMode;
            }
            return PartialView("_ExtraFields", recordExtraFields);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public IActionResult UpdateExtraFields(RecordExtraField record)
        {
            try
            {
                var result = _extraFieldDataAccess.SaveExtraFields(record);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex.Message);
            }
            var recordExtraFields = _extraFieldDataAccess.GetExtraFieldsById(record.Id);
            return PartialView("_ExtraFields", recordExtraFields);
        }
        [HttpPost]
        public async Task<IActionResult> GenerateTokenForUser()
        {
            try
            {
                //get current user email address.
                var emailAddress = User.FindFirstValue(ClaimTypes.Email);
                if (!string.IsNullOrWhiteSpace(emailAddress))
                {
                    var result = await _loginLogic.GenerateTokenForEmailAddress(emailAddress, false);
                    return Json(result);
                }
                return Json(false);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex.Message);
                return Json(false);
            }
        }
        [HttpPost]
        public IActionResult UpdateUserAccount(LoginModel userAccount)
        {
            try
            {
                var userId = GetUserID();
                if (userId > 0)
                {
                    var result = _loginLogic.UpdateUserDetails(userId, userAccount);
                    return Json(result);
                }
                return Json(OperationResponse.Failed());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex.Message);
                return Json(OperationResponse.Failed());
            }
        }
        [HttpGet]
        public IActionResult GetUserAccountInformationModal()
        {
            var emailAddress = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
            var userName = User?.Identity?.Name ?? string.Empty;
            bool userCanResetPassword = _loginLogic.GetUserCanResetPassword(GetUserID());
            return PartialView("_AccountModal", new UserDataViewModel() { EmailAddress = emailAddress, UserName = userName, CanResetPassword = userCanResetPassword });
        }
        [HttpGet]
        public IActionResult GetHouseholdModal()
        {
            var households = _userLogic.GetHouseholdForParentUserId(GetUserID());
            if (households.Any())
            {
                households = households.OrderBy(x => x.UserName).ToList();
            }
            var userhouseholds = _userLogic.GetHouseholdForChildUserId(GetUserID());
            if (userhouseholds.Any())
            {
                userhouseholds = userhouseholds.OrderBy(x => x.UserName).ToList();
            }
            var viewModel = new UserHouseholdUserViewModel()
            {
                Households = households,
                UserHouseholds = userhouseholds
            };
            return PartialView("_UserHouseholdModal", viewModel);
        }
        [HttpPost]
        public IActionResult RemoveUserFromHousehold(int userId)
        {
            var result = _userLogic.DeleteUserFromHousehold(GetUserID(), userId);
            return Json(result);
        }
        [HttpPost]
        public IActionResult LeaveHousehold(int userId)
        {
            var result = _userLogic.DeleteUserFromHousehold(userId, GetUserID());
            return Json(result);
        }
        [HttpPost]
        public IActionResult ModifyUserHouseholdPermissions(int userId, List<HouseholdPermission> permissions)
        {
            var result = _userLogic.UpdateUserHousehold(GetUserID(), userId, permissions);
            return Json(result);
        }
        [HttpPost]
        public IActionResult AddUserToHousehold(string username)
        {
            var result = _userLogic.AddUserToHousehold(GetUserID(), username);
            return Json(result);
        }
        [HttpGet]
        public IActionResult GetUserAPIKeys()
        {
            var result = _userLogic.GetAPIKeysByUserId(GetUserID());
            return PartialView("_UserApiKeysModal", result);
        }
        [HttpGet]
        public IActionResult GetCreateApiKeyModal()
        {
            return PartialView("_CreateApiKeyModal");
        }
        [HttpPost]
        public IActionResult CreateAPIKeyForUser(string keyName, List<HouseholdPermission> permissions)
        {
            var result = _userLogic.CreateAPIKey(GetUserID(), keyName, permissions);
            return Json(result);
        }
        [HttpPost]
        public IActionResult DeleteAPIKeyForUser(int keyId)
        {
            var result = _userLogic.DeleteAPIKeyByKeyIdAndUserId(keyId, GetUserID());
            return Json(OperationResponse.Conditional(result, "API Key Deleted", StaticHelper.GenericErrorMessage));
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public IActionResult GetRootAccountInformationModal()
        {
            var userName = User?.Identity?.Name ?? string.Empty;
            return PartialView("_RootAccountModal", new UserData() { UserName = userName });
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public IActionResult GetTranslatorEditor(string userLanguage)
        {
            var translationData = _translationHelper.GetTranslations(userLanguage);
            return PartialView("_TranslationEditor", translationData);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpPost]
        public IActionResult SaveTranslation(IFormFile file)
        {
            var userLanguage = Path.GetFileNameWithoutExtension(file.FileName);
            var translationData = new Dictionary<string, string>();
            using (var sReader = new StreamReader(file.OpenReadStream()))
            {
                var sData = sReader.ReadToEnd();
                translationData = JsonSerializer.Deserialize<Dictionary<string, string>>(sData) ?? new Dictionary<string, string>();
            }
            var result = _translationHelper.SaveTranslation(userLanguage, translationData);
            return Json(result);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpPost]
        public IActionResult ExportTranslation(IFormFile file)
        {
            var result = string.Empty;
            using (var sReader = new StreamReader(file.OpenReadStream()))
            {
                var fileName = $"{Guid.NewGuid()}.json";
                var sData = sReader.ReadToEnd();
                result = _fileHelper.WriteFileToTemp(fileName, sData);
            }
            return Json(result);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public async Task<IActionResult> GetAvailableTranslations()
        {
            try
            {
                var httpClient = _httpClientFactory.CreateClient();
                var translations = await httpClient.GetFromJsonAsync<Translations>(StaticHelper.TranslationDirectoryPath) ?? new Translations();
                return PartialView("_Translations", translations);
            }
            catch (Exception ex)
            {
                _logger.LogError($"Unable to retrieve translations: {ex.Message}");
                return PartialView("_Translations", new Translations());
            }
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public async Task<IActionResult> DownloadTranslation(string continent, string name)
        {
            try
            {
                var httpClient = _httpClientFactory.CreateClient();
                var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath(continent, name)) ?? new Dictionary<string, string>();
                if (translationData.Any())
                {
                    var result = _translationHelper.SaveTranslation(name, translationData);
                    if (!result.Success)
                    {
                        return Json(false);
                    }
                }
                else
                {
                    _logger.LogError($"Unable to download translation: {name}");
                    return Json(false);
                }
                return Json(true);
            }
            catch (Exception ex)
            {
                _logger.LogError($"Unable to download translation: {ex.Message}");
                return Json(false);
            }
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public async Task<IActionResult> DownloadAllTranslations()
        {
            try
            {
                var httpClient = _httpClientFactory.CreateClient();
                var translations = await httpClient.GetFromJsonAsync<Translations>(StaticHelper.TranslationDirectoryPath) ?? new Translations();
                int translationsDownloaded = 0;
                foreach (string translation in translations.Asia)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("Asia", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success) 
                            {
                                translationsDownloaded++;
                            };
                        }
                    } 
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                foreach (string translation in translations.Africa)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("Africa", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success)
                            {
                                translationsDownloaded++;
                            };
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                foreach (string translation in translations.Europe)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("Europe", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success)
                            {
                                translationsDownloaded++;
                            };
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                foreach (string translation in translations.NorthAmerica)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("NorthAmerica", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success)
                            {
                                translationsDownloaded++;
                            };
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                foreach (string translation in translations.SouthAmerica)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("SouthAmerica", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success)
                            {
                                translationsDownloaded++;
                            };
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                foreach (string translation in translations.Oceania)
                {
                    try
                    {
                        var translationData = await httpClient.GetFromJsonAsync<Dictionary<string, string>>(StaticHelper.GetTranslationDownloadPath("Oceania", translation)) ?? new Dictionary<string, string>();
                        if (translationData.Any())
                        {
                            var result = _translationHelper.SaveTranslation(translation, translationData);
                            if (result.Success)
                            {
                                translationsDownloaded++;
                            };
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError($"Error Downloading Translation {translation}: {ex.Message} ");
                    }
                }
                if (translationsDownloaded > 0)
                {
                    return Json(OperationResponse.Succeed($"{translationsDownloaded} Translations Downloaded"));
                } else
                {
                    return Json(OperationResponse.Failed("No Translations Downloaded"));
                }
            }
            catch (Exception ex)
            {
                _logger.LogError($"Unable to retrieve translations: {ex.Message}");
                return Json(OperationResponse.Failed());
            }
        }
        public IActionResult GetVehicleSelector(int vehicleId)
        {
            var vehiclesStored = _dataAccess.GetVehicles();
            if (!User.IsInRole(nameof(UserData.IsRootUser)))
            {
                vehiclesStored = _userLogic.FilterUserVehicles(vehiclesStored, GetUserID());
            }
            if (vehicleId != default)
            {
                vehiclesStored.RemoveAll(x => x.Id == vehicleId);
            }
            var userConfig = _config.GetUserConfig(User);
            if (userConfig.HideSoldVehicles)
            {
                vehiclesStored.RemoveAll(x => !string.IsNullOrWhiteSpace(x.SoldDate));
            }
            if (userConfig.HiddenVehicles != null && userConfig.HiddenVehicles.Any())
            {
                vehiclesStored.RemoveAll(x => userConfig.HiddenVehicles.Contains(x.Id));
            }
            if (userConfig.VehicleOrder != null && userConfig.VehicleOrder.Any())
            {
                vehiclesStored = vehiclesStored
                    .OrderBy(v =>
                    {
                        var idx = userConfig.VehicleOrder.IndexOf(v.Id);
                        return idx == -1 ? int.MaxValue : idx;
                    })
                    .ThenBy(v => v.Id)
                    .ToList();
            }
            return PartialView("_VehicleSelector", vehiclesStored);
        }
        public IActionResult GetVehicleSelectorOdometer(int vehicleId)
        {
            var vehiclesStored = _dataAccess.GetVehicles();
            if (!User.IsInRole(nameof(UserData.IsRootUser)))
            {
                vehiclesStored = _userLogic.FilterUserVehicles(vehiclesStored, GetUserID());
            }
            if (vehicleId != default)
            {
                vehiclesStored.RemoveAll(x => x.Id == vehicleId);
            }
            var userConfig = _config.GetUserConfig(User);
            if (userConfig.HideSoldVehicles)
            {
                vehiclesStored.RemoveAll(x => !string.IsNullOrWhiteSpace(x.SoldDate));
            }
            if (userConfig.HiddenVehicles != null && userConfig.HiddenVehicles.Any())
            {
                vehiclesStored.RemoveAll(x => userConfig.HiddenVehicles.Contains(x.Id));
            }
            if (userConfig.VehicleOrder != null && userConfig.VehicleOrder.Any())
            {
                vehiclesStored = vehiclesStored
                    .OrderBy(v =>
                    {
                        var idx = userConfig.VehicleOrder.IndexOf(v.Id);
                        return idx == -1 ? int.MaxValue : idx;
                    })
                    .ThenBy(v => v.Id)
                    .ToList();
            }
            return PartialView("_VehicleSelectorOdometer", vehiclesStored);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpGet]
        public IActionResult GetCustomWidgetEditor()
        {
            if (_config.GetCustomWidgetsEnabled())
            {
                var customWidgetData = _fileHelper.GetWidgets();
                return PartialView("_WidgetEditor", customWidgetData);
            }
            return Json(string.Empty);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpPost]
        public IActionResult SaveCustomWidgets(string widgetsData)
        {
            if (_config.GetCustomWidgetsEnabled())
            {
                var saveResult = _fileHelper.SaveWidgets(widgetsData);
                return Json(saveResult);
            }
            return Json(false);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [HttpPost]
        public IActionResult DeleteCustomWidgets()
        {
            if (_config.GetCustomWidgetsEnabled())
            {
                var deleteResult = _fileHelper.DeleteWidgets();
                return Json(deleteResult);
            }
            return Json(false);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public IActionResult GetLocaleSample(string locale, string dtlocale)
        {
            var cultureInfo = new CultureInfo(locale);
            if (!string.IsNullOrWhiteSpace(dtlocale))
            {
                var datetimeCulture = CultureInfo.GetCultureInfo(dtlocale);
                cultureInfo.DateTimeFormat = datetimeCulture.DateTimeFormat;
            }
            var viewModel = new LocaleSample
            {
                ShortDateSample = DateTime.Now.ToString(cultureInfo.DateTimeFormat.ShortDatePattern, cultureInfo.DateTimeFormat),
                ShortDateTimeSample = DateTime.Now.ToString("G", cultureInfo.DateTimeFormat),
                CurrencySample = 13.45M.ToString("C", cultureInfo),
                NumberSample = 123456.ToString("N", cultureInfo),
                DecimalSample = 123456.78M.ToString("N2", cultureInfo),
                DecimalSeparatorMismatch = cultureInfo.NumberFormat.NumberDecimalSeparator.Trim() != cultureInfo.NumberFormat.CurrencyDecimalSeparator.Trim()
            };
            return PartialView("_LocaleSample", viewModel);
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public async Task<IActionResult> ImportOpenIDConfiguration(string configUrl)
        {
            if (!string.IsNullOrWhiteSpace(configUrl))
            {
                try
                {
                    var httpClient = _httpClientFactory.CreateClient();
                    var openIdConfig = await httpClient.GetFromJsonAsync<OpenIDProviderConfig>(configUrl);
                    return Json(openIdConfig);
                }
                catch (Exception ex)
                {
                    _logger.LogError($"Unable to retrieve OpenID Provider Config: {ex.Message}");
                }
            }
            return Json(new OpenIDProviderConfig());
        }
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        [Route("/setup")]
        public IActionResult Setup()
        {
            var installedLocales = CultureInfo.GetCultures(CultureTypes.AllCultures).Select(x=>x.Name).ToList();
            installedLocales.RemoveAll(x => string.IsNullOrWhiteSpace(x));
            installedLocales.Insert(0, "");
            var viewModel = new ServerSettingsViewModel
            {
                LocaleOverride = _config.GetLocaleOverride(),
                LocaleDateTimeOverride = _config.GetLocaleDateTimeOverride(),
                AvailableLocales = installedLocales,
                PostgresConnection = _config.GetServerPostgresConnection(),
                AllowedFileExtensions = _config.GetAllowedFileUploadExtensions(),
                CustomLogoURL = _config.GetLogoUrl(),
                CustomSmallLogoURL = _config.GetSmallLogoUrl(),
                MessageOfTheDay = _config.GetMOTD(),
                WebHookURL = _config.GetWebHookUrl(),
                CustomWidgetsEnabled = _config.GetCustomWidgetsEnabled(),
                InvariantAPIEnabled = _config.GetInvariantApi(),
                WebSocketEnabled = _config.GetWebSocketEnabled(),
                ResizeThumbnail = _config.GetResizeThumbnailEnabled(),
                SMTPConfig = _config.GetMailConfig(),
                Domain = _config.GetServerDomain(),
                OIDCConfig = _config.GetOpenIDConfig(),
                OpenRegistration = _config.GetServerOpenRegistration(),
                DisableRegistration = _config.GetServerDisabledRegistration(),
                ReminderUrgencyConfig = _config.GetReminderUrgencyConfig(),
                EnableAuth = _config.GetServerAuthEnabled(),
                DefaultReminderEmail = _config.GetDefaultReminderEmail(),
                EnableRootUserOIDC = _config.GetEnableRootUserOIDC(),
                CookieLifeSpan = _config.GetAuthCookieLifeSpan().ToString(),
                KestrelAppConfig = _config.GetKestrelAppConfig(),
                EnableAutomatedEvents = _config.GetAutomatedEventsEnabled(),
                NotificationConfig = _config.GetNotificationConfig(),
                SkippedSettings = _config.GetSkippedSettings()
            };
            return View(viewModel);
        }
        [HttpGet]
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public IActionResult GetNotificationServiceConfigPartialView()
        {
            return PartialView("_NotificationServiceConfig", new NotificationServiceConfig());
        }
        [HttpPost]
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public IActionResult WriteServerConfiguration(ServerConfig serverConfig)
        {
            var result = _config.SaveServerConfig(serverConfig);
            return Json(result);
        }
        [HttpPost]
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public async Task<IActionResult> SendTestEmail(string emailAddress, MailConfig mailConfig)
        {
            var result = await _mailHelper.SendTestEmail(emailAddress, mailConfig);
            return Json(result);
        }
        [HttpPost]
        [Authorize(Roles = nameof(UserData.IsRootUser))]
        public async Task<IActionResult> SendTestNotification(NotificationServiceConfig serviceConfig)
        {
            try
            {
                List<ReminderUrgency> testUrgencies = new List<ReminderUrgency> { ReminderUrgency.NotUrgent, ReminderUrgency.Urgent, ReminderUrgency.VeryUrgent, ReminderUrgency.PastDue };
                foreach(ReminderUrgency reminderUrgency in testUrgencies)
                {
                    var testReminder = new ReminderRecordViewModel
                    {
                        Urgency = reminderUrgency,
                        Description = "Test"
                    };
                    var testVehicle = new Vehicle
                    {
                        Id = 1,
                        Year = 1992,
                        Make = "Make",
                        Model = "Model",
                        LicensePlate = "Identifier",
                        VehicleIdentifier = "LicensePlate"
                    };
                    await _notificationLogic.SendNotificationToExternalServices(serviceConfig, testReminder, testVehicle);
                }
                return Json(OperationResponse.Succeed("Notification Sent!"));
            } catch (Exception ex)
            {
                _logger.LogError($"Error Sending Test Notification: {ex.Message}");
                return Json(OperationResponse.Failed());
            }
        }
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
