$.expr.pseudos.containsNC = $.expr.createPseudo(function (arg) {
    return function (elem) {
        return $(elem).text().toUpperCase().indexOf(arg.toUpperCase()) >= 0;
    };
});
const mobileScreen = window.matchMedia("(max-width: 575px)");
var eventHubConn = undefined;
function returnToGarage() {
    window.location.href = '/Home';
}
function confirmDelete(message, callBack) {
    Swal.fire({
        title: "Confirm Deletion?",
        text: message,
        showCancelButton: true,
        confirmButtonText: "Delete",
        confirmButtonColor: "#dc3545"
    }).then((result) => {
        callBack(result);
    });
}
function successToast(message) {
    Swal.fire({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        title: message,
        timerProgressBar: true,
        icon: "success",
        didOpen: (toast) => {
            toast.onmouseenter = Swal.stopTimer;
            toast.onmouseleave = Swal.resumeTimer;
        }
    })
}
function errorToast(message) {
    Swal.fire({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        title: message,
        timerProgressBar: true,
        icon: "error",
        didOpen: (toast) => {
            toast.onmouseenter = Swal.stopTimer;
            toast.onmouseleave = Swal.resumeTimer;
        }
    })
}
function infoToast(message) {
    Swal.fire({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        title: message,
        timerProgressBar: true,
        icon: "info",
        didOpen: (toast) => {
            toast.onmouseenter = Swal.stopTimer;
            toast.onmouseleave = Swal.resumeTimer;
        }
    })
}
function warnToast(message) {
    Swal.fire({
        toast: true,
        position: "top-end",
        showConfirmButton: false,
        timer: 3000,
        title: message,
        timerProgressBar: true,
        icon: "warning",
        didOpen: (toast) => {
            toast.onmouseenter = Swal.stopTimer;
            toast.onmouseleave = Swal.resumeTimer;
        }
    })
}
function viewVehicle(vehicleId, tab) {
    if (tab != undefined) {
        window.location.href = `/Vehicle/Index?vehicleId=${vehicleId}&tab=${tab}`;
    } else {
        window.location.href = `/Vehicle/Index?vehicleId=${vehicleId}`;
    }
}
function saveVehicle(isEdit) {
    var vehicleId = getVehicleModelData().id;
    var vehicleYear = $("#inputYear").val();
    var vehicleMake = $("#inputMake").val();
    var vehicleModel = $("#inputModel").val();
    var vehicleTags = $("#inputTag").val();
    var vehiclePurchaseDate = $("#inputPurchaseDate").val();
    var vehicleSoldDate = $("#inputSoldDate").val();
    var vehicleLicensePlate = $("#inputLicensePlate").val();
    var vehicleIsElectric = $("#inputFuelType").val() == 'Electric';
    var vehicleIsDiesel = $("#inputFuelType").val() == 'Diesel';
    var vehicleUseHours = $("#inputUseHours").is(":checked");
    var vehicleOdometerOptional = $("#inputOdometerOptional").is(":checked");
    var vehicleHasOdometerAdjustment = $("#inputHasOdometerAdjustment").is(':checked');
    var vehicleOdometerMultiplier = $("#inputOdometerMultiplier").val();
    var vehicleOdometerDifference = parseInt(globalParseFloat($("#inputOdometerDifference").val())).toString();
    var vehiclePurchasePrice = $("#inputPurchasePrice").val();
    var vehicleSoldPrice = $("#inputSoldPrice").val();
    var vehicleIdentifier = $("#inputIdentifier").val();
    var vehicleDashboardMetrics = $("#collapseMetricInfo :checked").map(function () {
        return this.value;
    }).toArray();
    var extraFields = getAndValidateExtraFields();
    //validate
    var hasError = false;
    if (extraFields.hasError) {
        hasError = true;
    }
    if (vehicleYear.trim() == '' || parseInt(vehicleYear) < 1900) {
        hasError = true;
        $("#inputYear").addClass("is-invalid");
    } else {
        $("#inputYear").removeClass("is-invalid");
    }
    if (vehicleMake.trim() == '') {
        hasError = true;
        $("#inputMake").addClass("is-invalid");
    } else {
        $("#inputMake").removeClass("is-invalid");
    }
    if (vehicleModel.trim() == '') {
        hasError = true;
        $("#inputModel").addClass("is-invalid");
    } else {
        $("#inputModel").removeClass("is-invalid");
    }
    if (vehicleIdentifier == "LicensePlate") {
        if (vehicleLicensePlate.trim() == '') {
            hasError = true;
            $("#inputLicensePlate").addClass("is-invalid");
        } else {
            $("#inputLicensePlate").removeClass("is-invalid");
        }
    } else {
        $("#inputLicensePlate").removeClass("is-invalid");
        //check if extra fields have value.
        var vehicleIdentifierExtraField = extraFields.extraFields.filter(x => x.name == vehicleIdentifier);
        //check if extra field exists.
        if (vehicleIdentifierExtraField.length == 0) {
            $(".modal.fade.show").find(`.extra-field [placeholder='${vehicleIdentifier}']`).addClass("is-invalid");
            hasError = true;
        } else {
            $(".modal.fade.show").find(`.extra-field [placeholder='${vehicleIdentifier}']`).removeClass("is-invalid");
        }
    }
    
    if (vehicleHasOdometerAdjustment) {
        //validate odometer adjustments
        //validate multiplier
        if (vehicleOdometerMultiplier.trim() == '' || !isValidMoney(vehicleOdometerMultiplier)) {
            hasError = true;
            $("#inputOdometerMultiplier").addClass("is-invalid");
        } else {
            $("#inputOdometerMultiplier").removeClass("is-invalid");
        }
        //validate difference
        if (vehicleOdometerDifference.trim() == '' || isNaN(vehicleOdometerDifference)) {
            hasError = true;
            $("#inputOdometerDifference").addClass("is-invalid");
        } else {
            $("#inputOdometerDifference").removeClass("is-invalid");
        }
    }
    if (vehiclePurchasePrice.trim() != '' && !isValidMoney(vehiclePurchasePrice)) {
        hasError = true;
        $("#inputPurchasePrice").addClass("is-invalid");
        $("#collapsePurchaseInfo").collapse('show');
    } else {
        $("#inputPurchasePrice").removeClass("is-invalid");
    }
    if (vehicleSoldPrice.trim() != '' && !isValidMoney(vehicleSoldPrice)) {
        hasError = true;
        $("#inputSoldPrice").addClass("is-invalid");
        $("#collapsePurchaseInfo").collapse('show');
    } else {
        $("#inputSoldPrice").removeClass("is-invalid");
    }
    if (vehiclePurchaseDate.trim() != '' && vehicleSoldDate.trim() != '') {
        let purchaseTicks = $("#inputPurchaseDate").datepicker('getDate')?.getTime();
        let soldTicks = $("#inputSoldDate").datepicker('getDate')?.getTime();
        if (!purchaseTicks || !soldTicks || purchaseTicks > soldTicks) {
            hasError = true;
            $("#inputPurchaseDate").addClass("is-invalid");
            $("#inputSoldDate").addClass("is-invalid");
            $("#collapsePurchaseInfo").collapse('show');
        } else {
            $("#inputPurchaseDate").removeClass("is-invalid");
            $("#inputSoldDate").removeClass("is-invalid");
        }
    } else {
        $("#inputPurchaseDate").removeClass("is-invalid");
        $("#inputSoldDate").removeClass("is-invalid");
    }
    if (hasError) {
        return;
    }
    $.post('/Vehicle/SaveVehicle', {
        id: vehicleId,
        imageLocation: uploadedFile,
        mapLocation: uploadedMap,
        year: vehicleYear,
        make: vehicleMake,
        model: vehicleModel,
        licensePlate: vehicleLicensePlate,
        isElectric: vehicleIsElectric,
        isDiesel: vehicleIsDiesel,
        tags: vehicleTags,
        useHours: vehicleUseHours,
        extraFields: extraFields.extraFields,
        purchaseDate: vehiclePurchaseDate,
        soldDate: vehicleSoldDate,
        odometerOptional: vehicleOdometerOptional,
        hasOdometerAdjustment: vehicleHasOdometerAdjustment,
        odometerMultiplier: vehicleOdometerMultiplier,
        odometerDifference: vehicleOdometerDifference,
        purchasePrice: vehiclePurchasePrice,
        soldPrice: vehicleSoldPrice,
        dashboardMetrics: vehicleDashboardMetrics,
        vehicleIdentifier: vehicleIdentifier
    }, function (data) {
        if (data.success) {
            if (!isEdit) {
                successToast("Vehicle Added");
                hideAddVehicleModal();
                loadGarage();
            }
            else {
                successToast("Vehicle Updated");
                hideEditVehicleModal();
                //persist current tab
                let currentParams = new URLSearchParams(window.location.search);
                let currentTab = currentParams.get('tab');
                if (currentTab == undefined || currentTab == '' || currentTab == null) {
                    currentTab = getDefaultTabName();
                }
                viewVehicle(vehicleId, currentTab);
            }
        } else {
            errorToast(data.message);
        }
    });
}
function toggleOdometerAdjustment() {
    var isChecked = $("#inputHasOdometerAdjustment").is(':checked');
    if (isChecked) {
        $("#odometerAdjustments").collapse('show');
    } else {
        $("#odometerAdjustments").collapse('hide');
    }
}
function setUploadedFile(data) {
    uploadedFile = data;
}
function setUploadedMap(data) {
    uploadedMap = data;
}
function handleVehicleMapCheckChanged() {
    let vehicleHasMap = $("#inputHasVehicleMap").is(":checked");
    if (vehicleHasMap) {
        $("#inputMap").off('cancel').on('cancel', function () {
            $("#inputHasVehicleMap").prop('checked', false);
        });
        $("#inputMap").trigger('click');
    } else {
        uploadedMap = '';
    }
}
function uploadMap(event) {
    let selectedMapFile = event.files[0];
    uploadFileAsync(selectedMapFile, setUploadedMap);
}
function uploadThumbnail(event) {
    var originalImage = event.files[0];
    if (getGlobalConfig().resizeThumbnailEnabled) {
        let maxHeight = 290;
        try {
            //load image and perform Hermite resize
            var img = new Image();
            img.onload = function () {
                URL.revokeObjectURL(img.src);
                var imgWidth = img.width;
                var imgHeight = img.height;
                if (imgHeight > maxHeight) {
                    //only scale if height is greater than threshold
                    var imgScale = maxHeight / imgHeight;
                    var newImgWidth = imgWidth * imgScale;
                    var newImgHeight = imgHeight * imgScale;
                    var resizedCanvas = hermiteResize(img, newImgWidth, newImgHeight);
                    resizedCanvas.toBlob((blob) => {
                        let file = new File([blob], originalImage.name, { type: "image/jpeg" });
                        uploadFileAsync(file, setUploadedFile);
                    }, 'image/jpeg');
                } else {
                    uploadFileAsync(originalImage, setUploadedFile);
                }
            }
            img.src = URL.createObjectURL(originalImage);
        } catch (error) {
            console.log(`Error while attempting to upload and resize thumbnail - ${error}`);
            uploadFileAsync(originalImage, setUploadedFile);
        }
    } else {
        uploadFileAsync(originalImage, setUploadedFile);
    }
}
//Resize method using Hermite interpolation
//JS implementation by viliusle
function hermiteResize(origImg, width, height) {
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d");
    canvas.width = origImg.width;
    canvas.height = origImg.height;
    ctx.drawImage(origImg, 0, 0);

    var width_source = canvas.width;
    var height_source = canvas.height;
    width = Math.round(width);
    height = Math.round(height);

    var ratio_w = width_source / width;
    var ratio_h = height_source / height;
    var ratio_w_half = Math.ceil(ratio_w / 2);
    var ratio_h_half = Math.ceil(ratio_h / 2);

   
    var img = ctx.getImageData(0, 0, width_source, height_source);
    var img2 = ctx.createImageData(width, height);
    var data = img.data;
    var data2 = img2.data;

    for (var j = 0; j < height; j++) {
        for (var i = 0; i < width; i++) {
            var x2 = (i + j * width) * 4;
            var weight = 0;
            var weights = 0;
            var weights_alpha = 0;
            var gx_r = 0;
            var gx_g = 0;
            var gx_b = 0;
            var gx_a = 0;
            var center_y = (j + 0.5) * ratio_h;
            var yy_start = Math.floor(j * ratio_h);
            var yy_stop = Math.ceil((j + 1) * ratio_h);
            for (var yy = yy_start; yy < yy_stop; yy++) {
                var dy = Math.abs(center_y - (yy + 0.5)) / ratio_h_half;
                var center_x = (i + 0.5) * ratio_w;
                var w0 = dy * dy; //pre-calc part of w
                var xx_start = Math.floor(i * ratio_w);
                var xx_stop = Math.ceil((i + 1) * ratio_w);
                for (var xx = xx_start; xx < xx_stop; xx++) {
                    var dx = Math.abs(center_x - (xx + 0.5)) / ratio_w_half;
                    var w = Math.sqrt(w0 + dx * dx);
                    if (w >= 1) {
                        //pixel too far
                        continue;
                    }
                    //hermite filter
                    weight = 2 * w * w * w - 3 * w * w + 1;
                    var pos_x = 4 * (xx + yy * width_source);
                    //alpha
                    gx_a += weight * data[pos_x + 3];
                    weights_alpha += weight;
                    //colors
                    if (data[pos_x + 3] < 255)
                        weight = weight * data[pos_x + 3] / 250;
                    gx_r += weight * data[pos_x];
                    gx_g += weight * data[pos_x + 1];
                    gx_b += weight * data[pos_x + 2];
                    weights += weight;
                }
            }
            data2[x2] = gx_r / weights;
            data2[x2 + 1] = gx_g / weights;
            data2[x2 + 2] = gx_b / weights;
            data2[x2 + 3] = gx_a / weights_alpha;
        }
    }
    //clear and resize canvas
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);

    //draw
    ctx.putImageData(img2, 0, 0);
    return canvas;
}
function uploadFileAsync(event, callBack) {
    let formData = new FormData();
    if (event.files != undefined && event.files.length > 0) {
        formData.append("file", event.files[0]);
    } else {
        formData.append("file", event);
    }
    sloader.show();
    $.ajax({
        url: "/Files/HandleFileUpload",
        data: formData,
        cache: false,
        processData: false,
        contentType: false,
        type: 'POST'
    }).done((response) => {
        sloader.hide();
        if (response.trim() != '') {
            callBack(response);
        }
    }).fail(() => {
        sloader.hide();
        errorToast("An error has occurred, please check the file size and try again later.");
    });
}
function isValidMoney(input) {
    const euRegex = /^\$?(?=\(.*\)|[^()]*$)\(?\d{1,3}((\.\d{3}){0,8}|(\d{3}){0,8})(,\d{1,3}?)?\)?$/;
    const usRegex = /^\$?(?=\(.*\)|[^()]*$)\(?\d{1,3}((,\d{3}){0,8}|(\d{3}){0,8})(\.\d{1,3}?)?\)?$/;
    return (euRegex.test(input) || usRegex.test(input));
}
function initExtraFieldDatePicker(fieldName) {
    let inputField = $(`#${fieldName}`);
    if (inputField.length > 0) {
        inputField.datepicker({
            format: getShortDatePattern().pattern,
            autoclose: true,
            weekStart: getGlobalConfig().firstDayOfWeek
        });
    }
}
function initDatePicker(input, futureOnly) {
    if (futureOnly) {
        input.datepicker({
            startDate: "+0d",
            format: getShortDatePattern().pattern,
            autoclose: true,
            weekStart: getGlobalConfig().firstDayOfWeek
        });
    } else {
        input.datepicker({
            endDate: "+0d",
            format: getShortDatePattern().pattern,
            autoclose: true,
            weekStart: getGlobalConfig().firstDayOfWeek
        });
    }
}
function initTagSelector(input, noDataList) {
    if (noDataList) {
        input.tagsinput({
            useDataList: false
        });
    } else {
        input.tagsinput();
    }
}
function getAndValidateSelectedVehicle() {
    var selectedVehiclesArray = [];
    $("#vehicleSelector :checked").map(function () {
        selectedVehiclesArray.push(this.value);
    });
    if (selectedVehiclesArray.length == 0) {
        return {
            hasError: true,
            ids: []
        }
    } else {
        return {
            hasError: false,
            ids: selectedVehiclesArray
        }
    }
}
function showMobileNav() {
    $(".lubelogger-mobile-nav").addClass("lubelogger-mobile-nav-show");
    //hide body scrollbar
    $("body").css('overflow-y', 'hidden');
    $("body").css('position', 'fixed'); //iOS SafariWebKit hack fix
}
function hideMobileNav() {
    $(".lubelogger-mobile-nav").removeClass("lubelogger-mobile-nav-show");
    //re-enable scrollbar.
    $("body").css('overflow-y', 'auto');
    $("body").css('position', ''); //iOS SafariWebKit hack fix
}
var windowWidthForCompare = 0;
function bindWindowResize() {
    windowWidthForCompare = window.innerWidth;
    $(window).on('resize', function () {
        if (window.innerWidth != windowWidthForCompare) {
            hideMobileNav();
            windowWidthForCompare = window.innerWidth;
        }
    });
}
function encodeHTMLInput(input) {
    const encoded = document.createElement('div');
    encoded.innerText = input;
    return encoded.innerHTML;
}
function decodeHTMLEntities(text) {
    return $("<textarea/>")
        .html(text)
        .text();
}
var debounce = null;
function setDebounce(callBack) {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
        callBack();
    }, 1000);
}
function toggleSort(tabName, sender) {
    var sortColumn = sender.textContent;
    var sortAscIcon = '<i class="bi bi-sort-numeric-down ms-2"></i>';
    var sortDescIcon = '<i class="bi bi-sort-numeric-down-alt ms-2"></i>';
    sender = $(sender);
    //order of sort - asc, desc, reset
    if (sender.hasClass('sort-asc')) {
        sender.removeClass('sort-asc');
        sender.addClass('sort-desc');
        sender.html(`${sortColumn}${sortDescIcon}`);
        sortTable(tabName, sortColumn, true);
    } else if (sender.hasClass('sort-desc')) {
        //restore table
        sender.removeClass('sort-desc');
        sender.html(`${sortColumn}`);
        resetSortTable(tabName);
    } else {
        //first time sorting.
        //check if table was sorted before by a different column(only relevant to fuel tab)
        if ($("[default-sort]").length > 0 && ($(".sort-asc").length > 0 || $(".sort-desc").length > 0)) {
            //restore table state.
            resetSortTable(tabName);
            //reset other sorted columns
            if ($(".sort-asc").length > 0) {
                $(".sort-asc").html($(".sort-asc").html().replace(sortAscIcon, ""));
                $(".sort-asc").removeClass("sort-asc");
            }
            if ($(".sort-desc").length > 0) {
                $(".sort-desc").html($(".sort-desc").html().replace(sortDescIcon, ""));
                $(".sort-desc").removeClass("sort-desc");
            }
        }
        sender.addClass('sort-asc');
        sender.html(`${sortColumn}${sortAscIcon}`);
        //append sortRowId to the table rows if nothing has been appended yet.
        if ($("[default-sort]").length == 0) {
            $(`#${tabName} table tbody tr`).map((index, elem) => {
                $(elem).attr("default-sort", index);
            });
        }
        sortTable(tabName, sortColumn, false);
    }
}
function sortTable(tabName, columnName, desc) {
    //get column index.
    var columns = $(`#${tabName} table th`).toArray().map(x => x.innerText);
    var colIndex = columns.findIndex(x => x == columnName);
    //get row data
    var rowData = $(`#${tabName} table tbody tr`);
    var sortedRow = rowData.toArray().sort((a, b) => {
        var currentVal = globalParseFloat(a.children[colIndex].textContent);
        var nextVal = globalParseFloat(b.children[colIndex].textContent);
        if (desc) {
            return nextVal - currentVal;
        } else {
            return currentVal - nextVal;
        }
    });
    $(`#${tabName} table tbody`).html(sortedRow);
}
function resetSortTable(tabName) {
    var rowData = $(`#${tabName} table tbody tr`);
    var sortedRow = rowData.toArray().sort((a, b) => {
        var currentVal = $(a).attr('default-sort');
        var nextVal = $(b).attr('default-sort');
        return currentVal - nextVal;
    });
    $(`#${tabName} table tbody`).html(sortedRow);
}
function filterTable(tabName, sender) {
    var rowData = $(`#${tabName} table tbody tr`);
    if (sender == undefined) {
        rowData.removeClass('override-hide');
        return;
    }
    var tagName = sender.textContent;
    //check for other applied filters
    if ($(sender).hasClass("bg-primary")) {
        rowData.removeClass('override-hide');
        $(sender).removeClass('bg-primary');
        $(sender).addClass('bg-secondary');
        updateAggregateLabels();
    } else {
        //hide table rows.
        rowData.addClass('override-hide');
        $(`[data-tags~='${tagName}']`).removeClass('override-hide');
        updateAggregateLabels();
        if ($(".tagfilter.bg-primary").length > 0) {
            //disabling other filters
            $(".tagfilter.bg-primary").addClass('bg-secondary');
            $(".tagfilter.bg-primary").removeClass('bg-primary');
        }
        $(sender).addClass('bg-primary');
        $(sender).removeClass('bg-secondary');
    }
}

function updateAggregateLabels() {
    //Sum
    var sumLabel = $("[data-aggregate-type='sum']");
    if (sumLabel.length > 0) {
        var labelsToSum = $("[data-record-type='cost']").parent(":not('.override-hide')").children("[data-record-type='cost']").toArray();
        var newSum = "0.00";
        if (labelsToSum.length > 0) {
            newSum = labelsToSum.map(x => globalParseFloat(x.textContent)).reduce((a, b) => a + b).toFixed(2);
        }
        sumLabel.text(`${sumLabel.text().split(':')[0]}: ${globalAppendCurrency(globalFloatToString(newSum))}`)
    }
    //Sum Distance
    var sumDistanceLabel = $("[data-aggregate-type='sum-distance']");
    if (sumDistanceLabel.length > 0) {
        var distanceLabelsToSum = $("[data-record-type='distance']").parent(":not('.override-hide')").children("[data-record-type='distance']").toArray();
        var newDistanceSum = 0;
        if (distanceLabelsToSum.length > 0) {
            newDistanceSum = distanceLabelsToSum.map(x => globalParseFloat(x.textContent)).reduce((a, b) => a + b).toFixed(0);
        }
        sumDistanceLabel.text(`${sumDistanceLabel.text().split(':')[0]}: ${newDistanceSum}`)
    }
    //Count
    var newCount = $("[data-record-type='cost']").parent(":not('.override-hide')").length;
    var countLabel = $("[data-aggregate-type='count']");
    countLabel.text(`${countLabel.text().split(':')[0]}: ${newCount}`);
}

function uploadVehicleFilesAsync(event) {
    let formData = new FormData();
    var files = event.files;
    for (var x = 0; x < files.length; x++) {
        formData.append("file", files[x]);
    }
    sloader.show();
    $.ajax({
        url: "/Files/HandleMultipleFileUpload",
        data: formData,
        cache: false,
        processData: false,
        contentType: false,
        type: 'POST'
    }).done((response) => {
        sloader.hide();
        $(event).val(""); //clear out the filename from the uploader
        if (response.length > 0) {
            uploadedFiles.push.apply(uploadedFiles, response);
            $.post('/Vehicle/GetFilesPendingUpload', { uploadedFiles: uploadedFiles }, function (viewData) {
                $("#filesPendingUpload").html(viewData);
            });
        }
    }).fail(() => {
        sloader.hide();
        errorToast("An error has occurred, please check the file size and try again later.");
    });
}
function uploadVehicleLinksAsync(event) {
    event.stopPropagation();
    Swal.fire({
        title: 'Add Link',
        html: `
                    <input type="text" id="newLinkName" class="swal2-input" placeholder="Link Name" onkeydown="handleSwalEnter(event)">
                    <input type="text" id="newLinkLocation" class="swal2-input" placeholder="Link Location" onkeydown="handleSwalEnter(event)">
                    `,
        confirmButtonText: 'Add Link',
        focusConfirm: false,
        preConfirm: () => {
            const newLinkName = $("#newLinkName").val();
            const newLinkLocation = $("#newLinkLocation").val();
            if (!newLinkName) {
                Swal.showValidationMessage(`Please enter a valid link name`);
            }
            if (!newLinkLocation) {
                Swal.showValidationMessage(`Please enter a valid link location`);
            }
            return { newLinkName, newLinkLocation }
        },
    }).then(function (result) {
        if (result.isConfirmed) {
            uploadedFiles.push({ name: result.value.newLinkName, location: result.value.newLinkLocation, isPending: true });
            $.post('/Vehicle/GetFilesPendingUpload', { uploadedFiles: uploadedFiles }, function (viewData) {
                $("#filesPendingUpload").html(viewData);
            });
        }
    });
}
function deleteFileFromUploadedFiles(fileLocation, event) {
    event.parentElement.parentElement.parentElement.remove();
    uploadedFiles = uploadedFiles.filter(x => x.location != fileLocation);
    if ($("#documentsPendingUploadList > li").length == 0) {
        $("#documentsPendingUploadLabel").text("");
    }
    if ($("#uploadedDocumentsList > li").length == 0) {
        $("#uploadedDocumentsLabel").text("");
    }
}
function editFileName(fileLocation, event) {
    let currentFileName = $(event.parentElement.parentElement).find('a > .text-link').text();
    Swal.fire({
        title: 'Rename File or Link',
        html: `
                    <input type="text" id="newFileName" class="swal2-input" placeholder="New Name" onkeydown="handleSwalEnter(event)" value="${currentFileName}">
                    `,
        confirmButtonText: 'Rename',
        focusConfirm: false,
        preConfirm: () => {
            const newFileName = $("#newFileName").val();
            if (!newFileName) {
                Swal.showValidationMessage(`Please enter a valid name`)
            }
            return { newFileName }
        },
    }).then(function (result) {
        if (result.isConfirmed) {
            var linkDisplayObject = $(event.parentElement.parentElement).find('a > .text-link');
            linkDisplayObject.text(result.value.newFileName);
            var editFileIndex = uploadedFiles.findIndex(x => x.location == fileLocation);
            uploadedFiles[editFileIndex].name = result.value.newFileName;
        }
    });
}
var scrollPosition = 0;
var savedTag = '';
function saveScrollPosition() {
    scrollPosition = $(".vehicleDetailTabContainer").scrollTop();
    let selectedTagElem = $(".tagfilter.bg-primary");
    if (selectedTagElem.length > 0) {
        savedTag = selectedTagElem.text();
    }
}
function restoreScrollPosition() {
    $(".vehicleDetailTabContainer").scrollTop(scrollPosition);
    scrollPosition = 0;
    if (savedTag != '') {
        let availableTagElem = $(".tagfilter").filter((index, elem) => $(elem).text() == savedTag);
        if (availableTagElem.length > 0) {
            availableTagElem.trigger('click');
        }
        savedTag = '';
    }
}
function toggleMarkDownOverlay(textAreaName) {
    var textArea = $(`#${textAreaName}`);
    if ($(".markdown-overlay").length > 0) {
        $(".markdown-overlay").remove();
        return;
    }
    var text = textArea.val();
    if (text == undefined) {
        return;
    }
    if (text.length > 0) {
        var formatted = markdown(text);
        //var overlay div
        var overlayDiv = `<div class='markdown-overlay' style="z-index: 1060; position:absolute; top:${textArea.css('top')}; left:${textArea.css('left')}; width:${textArea.css('width')}; height:${textArea.css('height')}; padding:${textArea.css('padding')}; overflow-y:auto; background-color:var(--bs-modal-bg);">${formatted}</div>`;
        textArea.parent().children(`label[for=${textAreaName}]`).append(overlayDiv);
    }
}
function setMarkDownStickerNotes() {
    var stickerContainers = $(".stickerNote");
    if (stickerContainers.length > 0) {
        stickerContainers.map((index, elem) => {
            let originalStickerNote = $(elem).html().trim();
            let markDownStickerNote = markdown(originalStickerNote);
            $(elem).html(markDownStickerNote);
        });
    }
}
function showLinks(e) {
    var textAreaName = $(e.parentElement).attr("for");
    toggleMarkDownOverlay(textAreaName);
}
function printTab() {
    setTimeout(function () {
        window.print();
    }, 500);
}
function printContainer(htmlData) {
    $(".vehicleDetailTabContainer").addClass("hideOnPrint");
    $(".stickerPrintContainer").addClass("showOnPrint");
    $(".stickerPrintContainer").removeClass("hideOnPrint");
    $(".stickerPrintContainer").html(htmlData);
    setTimeout(function () {
        window.print();
        setTimeout(function () {
            $(".stickerPrintContainer").removeClass("showOnPrint");
            $(".stickerPrintContainer").addClass("hideOnPrint");
            $(".vehicleDetailTabContainer").removeClass("hideOnPrint");
            $(".stickerPrintContainer").html("");
        }, 1000);
    }, 500);
}
function printTabStickers(ids, source) {
    var vehicleId = GetVehicleId().vehicleId;
    $.post('/Vehicle/PrintRecordStickers', {
        vehicleId: vehicleId,
        recordIds: ids,
        importMode: source
    }, function (data) {
        if (isOperationResponse(data)) {
            return;
        }
        else if (data) {
            printContainer(data);
        }
    })
}
function getAndValidateCSVExportParameter() {
    let tagFilterMode = $("#tagSelector").val();
    let tagsToFilter = $("#tagSelectorInput").val();
    let filterByDateRange = $("#dateRangeSelector").is(":checked");
    let startDate = $("#dateRangeStartDate").val();
    let endDate = $("#dateRangeEndDate").val();
    let hasValidationError = false;
    let validationErrorMessage = "";
    if (filterByDateRange) {
        //validate date range
        let startDateTicks = $("#dateRangeStartDate").datepicker('getDate')?.getTime();
        let endDateTicks = $("#dateRangeEndDate").datepicker('getDate')?.getTime();
        if (!startDateTicks || !endDateTicks || startDateTicks > endDateTicks) {
            hasValidationError = true;
            validationErrorMessage = "Invalid date range";
        }
    }
    if (hasValidationError) {
        return {
            hasError: true,
            errorMessage: validationErrorMessage,
            tagFilter: tagFilterMode,
            tags: [],
            filterByDateRange: filterByDateRange,
            starDate: '',
            endDate: ''
        }
    } else {
        return {
            hasError: false,
            errorMessage: '',
            tagFilter: tagFilterMode,
            tags: tagsToFilter,
            filterByDateRange: filterByDateRange,
            startDate: startDate,
            endDate: endDate
        }
    }
}
function toggleCSVExportParameters() {
    if ($(".csv-export-parameters").hasClass("d-none")) {
        $(".csv-export-parameters").removeClass("d-none");
    } else {
        $(".csv-export-parameters").addClass("d-none");
    }
}
function getSavedCSVExportParameters(mode) {
    var vehicleId = GetVehicleId().vehicleId;
    let savedCsvExportParameters = sessionStorage.getItem(`${vehicleId}_csvExportParameters_${mode}`);
    if (savedCsvExportParameters != null) {
        savedCsvExportParameters = JSON.parse(savedCsvExportParameters);
        $("#tagSelector").val(savedCsvExportParameters.tagFilter);
        savedCsvExportParameters.tags.map(x => {
            $("#tagSelectorInput").append(`<option value='${x}'>${x}</option>`)
        });
        $("#dateRangeSelector").prop('checked', savedCsvExportParameters.filterByDateRange);
        $("#dateRangeStartDate").val(savedCsvExportParameters.startDate);
        $("#dateRangeEndDate").val(savedCsvExportParameters.endDate);
        if (savedCsvExportParameters.tags.length > 0 || savedCsvExportParameters.filterByDateRange) {
            $("#csvExportParameterToggle").trigger('click');
        }
    }
}
function exportVehicleData(mode) {
    var vehicleId = GetVehicleId().vehicleId;
    let bypassRecordTypes = ['PlanRecord', 'EquipmentRecord'];
    if (!bypassRecordTypes.includes(mode)) {
        $.get('/Vehicle/GetCSVExportParameters', function (paramData) {
            if (paramData) {
                Swal.fire({
                    html: paramData,
                    confirmButtonText: 'Generate CSV Export',
                    focusConfirm: false,
                    preConfirm: () => {
                        //validate
                        var exportParamsData = getAndValidateCSVExportParameter();
                        if (exportParamsData.hasError) {
                            Swal.showValidationMessage(exportParamsData.errorMessage);
                        }
                        return { exportParamsData };
                    },
                    didOpen: () => {
                        getSavedCSVExportParameters(mode);
                        initTagSelector($("#tagSelectorInput"));
                        initDatePicker($('#dateRangeStartDate'));
                        initDatePicker($('#dateRangeEndDate'));
                    }
                }).then(function (result) {
                    if (result.isConfirmed) {
                        sessionStorage.setItem(`${vehicleId}_csvExportParameters_${mode}`, JSON.stringify(result.value.exportParamsData));
                        $.post('/Vehicle/ExportFromVehicleToCsv', { vehicleId: vehicleId, mode: mode, exportParameters: result.value.exportParamsData }, function (data) {
                            if (isOperationResponse(data)) {
                                return;
                            }
                            else if (data) {
                                window.location.href = data;
                            }
                        });
                    }
                })
            }
        })
    }
    else {
        $.post('/Vehicle/ExportFromVehicleToCsv', { vehicleId: vehicleId, mode: mode }, function (data) {
            if (isOperationResponse(data)) {
                return;
            }
            else if (data) {
                window.location.href = data;
            }
        });
    }
}
function showBulkImportModal(mode) {
    $.get(`/Vehicle/GetBulkImportModalPartialView?mode=${mode}`, function (data) {
        if (data) {
            $("#bulkImportModalContent").html(data);
            $("#bulkImportModal").modal('show');
        }
    })
}
function hideBulkImportModal() {
    $("#bulkImportModal").modal('hide');
}
function getAndValidateExtraFields() {
    var hasError = false;
    var outputData = [];
    //get extra fields in modal that is currently open.
    var extraFieldsVisible = $(".modal.fade.show").find(".extra-field");
    extraFieldsVisible.map((index, elem) => {
        var extraFieldName = $(elem).children("label").text();
        var extraFieldInput = $(elem).find("input");
        var extraFieldValue = extraFieldInput.val();
        var extraFieldIsRequired = extraFieldInput.hasClass('extra-field-required');
        if (extraFieldIsRequired && extraFieldValue.trim() == '') {
            hasError = true;
            extraFieldInput.addClass("is-invalid");
        } else {
            extraFieldInput.removeClass("is-invalid");
        }
        //only push fields with value in them
        if (extraFieldValue.trim() != '') {
            outputData.push({ name: extraFieldName, value: extraFieldValue, isRequired: extraFieldIsRequired });
        }
    });
    return { hasError: hasError, extraFields: outputData };
}
function toggleSupplyUsageHistory() {
    var container = $("#supplyUsageHistoryModalContainer");
    if (container.hasClass("d-none")) {
        container.removeClass("d-none");
    } else {
        container.addClass("d-none");
    }
}
function moveRecords(ids, source, dest) {
    if (ids.length == 0) {
        return;
    }
    $("#workAroundInput").show();
    var friendlySource = "";
    var friendlyDest = "";
    var refreshDataCallBack;
    var recordVerbiage = ids.length > 1 ? `these ${ids.length} records` : "this record";
    switch (source) {
        case "ServiceRecord":
            friendlySource = "Service Records";
            refreshDataCallBack = getVehicleServiceRecords;
            break;
        case "RepairRecord":
            friendlySource = "Repairs";
            refreshDataCallBack = getVehicleCollisionRecords;
            break;
        case "UpgradeRecord":
            friendlySource = "Upgrades";
            refreshDataCallBack = getVehicleUpgradeRecords;
            break;
    }
    switch (dest) {
        case "ServiceRecord":
            friendlyDest = "Service Records";
            break;
        case "RepairRecord":
            friendlyDest = "Repairs";
            break;
        case "UpgradeRecord":
            friendlyDest = "Upgrades";
            break;
    }

    Swal.fire({
        title: "Confirm Move?",
        text: `Move ${recordVerbiage} from ${friendlySource} to ${friendlyDest}?`,
        showCancelButton: true,
        confirmButtonText: "Move",
        confirmButtonColor: "#dc3545"
    }).then((result) => {
        if (result.isConfirmed) {
            $.post('/Vehicle/MoveRecords', { recordIds: ids, source: source, destination: dest }, function (data) {
                if (data.success) {
                    successToast(`${ids.length} Record(s) Moved`);
                    var vehicleId = GetVehicleId().vehicleId;
                    refreshDataCallBack(vehicleId);
                } else {
                    errorToast(data.message);
                    $("#workAroundInput").hide();
                }
            });
        } else {
            $("#workAroundInput").hide();
        }
    });
}
function deleteRecords(ids, source) {
    if (ids.length == 0) {
        return;
    }
    $("#workAroundInput").show();
    var friendlySource = "";
    var refreshDataCallBack;
    var recordVerbiage = ids.length > 1 ? `these ${ids.length} records` : "this record";
    switch (source) {
        case "ServiceRecord":
            friendlySource = "Service Records";
            refreshDataCallBack = getVehicleServiceRecords;
            break;
        case "RepairRecord":
            friendlySource = "Repairs";
            refreshDataCallBack = getVehicleCollisionRecords;
            break;
        case "UpgradeRecord":
            friendlySource = "Upgrades";
            refreshDataCallBack = getVehicleUpgradeRecords;
            break;
        case "TaxRecord":
            friendlySource = "Taxes";
            refreshDataCallBack = getVehicleTaxRecords;
            break;
        case "SupplyRecord":
            friendlySource = "Supplies";
            refreshDataCallBack = getVehicleSupplyRecords;
            break;
        case "NoteRecord":
            friendlySource = "Notes";
            refreshDataCallBack = getVehicleNotes;
            break;
        case "OdometerRecord":
            friendlySource = "Odometer Records";
            refreshDataCallBack = getVehicleOdometerRecords;
            break;
        case "ReminderRecord":
            friendlySource = "Reminders";
            refreshDataCallBack = getVehicleReminders;
            break;
        case "GasRecord":
            friendlySource = "Fuel Records";
            refreshDataCallBack = getVehicleGasRecords;
            break;
        case "InspectionRecord":
            friendlySource = "Inspection Records";
            refreshDataCallBack = getVehicleInspectionRecords;
            break;
        case "EquipmentRecord":
            friendlySource = "Equipment Records";
            refreshDataCallBack = getVehicleEquipmentRecords;
            break;
    }

    confirmDelete(`Delete ${recordVerbiage} from ${friendlySource}?`, (result) => {
        if (result.isConfirmed) {
            $.post('/Vehicle/DeleteRecords', { recordIds: ids, importMode: source }, function (data) {
                if (data.success) {
                    successToast(`${ids.length} Record(s) Deleted`);
                    var vehicleId = GetVehicleId().vehicleId;
                    refreshDataCallBack(vehicleId);
                } else {
                    errorToast(data.message);
                    $("#workAroundInput").hide();
                }
            });
        } else {
            $("#workAroundInput").hide();
        }
    });
}
function duplicateRecords(ids, source) {
    if (ids.length == 0) {
        return;
    }
    $("#workAroundInput").show();
    var friendlySource = "";
    var refreshDataCallBack;
    var recordVerbiage = ids.length > 1 ? `these ${ids.length} records` : "this record";
    switch (source) {
        case "ServiceRecord":
            friendlySource = "Service Records";
            refreshDataCallBack = getVehicleServiceRecords;
            break;
        case "RepairRecord":
            friendlySource = "Repairs";
            refreshDataCallBack = getVehicleCollisionRecords;
            break;
        case "UpgradeRecord":
            friendlySource = "Upgrades";
            refreshDataCallBack = getVehicleUpgradeRecords;
            break;
        case "TaxRecord":
            friendlySource = "Taxes";
            refreshDataCallBack = getVehicleTaxRecords;
            break;
        case "SupplyRecord":
            friendlySource = "Supplies";
            refreshDataCallBack = getVehicleSupplyRecords;
            break;
        case "NoteRecord":
            friendlySource = "Notes";
            refreshDataCallBack = getVehicleNotes;
            break;
        case "OdometerRecord":
            friendlySource = "Odometer Records";
            refreshDataCallBack = getVehicleOdometerRecords;
            break;
        case "ReminderRecord":
            friendlySource = "Reminders";
            refreshDataCallBack = getVehicleReminders;
            break;
        case "GasRecord":
            friendlySource = "Fuel Records";
            refreshDataCallBack = getVehicleGasRecords;
            break;
        case "PlanRecord":
            friendlySource = "Plan";
            refreshDataCallBack = getVehiclePlanRecords;
            break;
        case "InspectionRecord":
            friendlySource = "Inspection Record";
            refreshDataCallBack = hideInspectionRecordTemplateModal;
            break;
        case "EquipmentRecord":
            friendlySource = "Equipment Records";
            refreshDataCallBack = getVehicleEquipmentRecords;
            break;
    }

    Swal.fire({
        title: "Confirm Duplicate?",
        text: `Duplicate ${recordVerbiage}?`,
        showCancelButton: true,
        confirmButtonText: "Duplicate",
        confirmButtonColor: "#dc3545"
    }).then((result) => {
        if (result.isConfirmed) {
            $.post('/Vehicle/DuplicateRecords', { recordIds: ids, importMode: source }, function (data) {
                if (data.success) {
                    successToast(`${ids.length} Record(s) Duplicated`);
                    var vehicleId = GetVehicleId().vehicleId;
                    refreshDataCallBack(vehicleId);
                } else {
                    errorToast(data.message);
                    $("#workAroundInput").hide();
                }
            });
        } else {
            $("#workAroundInput").hide();
        }
    });
}
function duplicateRecordsToOtherVehicles(ids, source) {
    if (ids.length == 0) {
        return;
    }
    $("#workAroundInput").show();
    var friendlySource = "";
    var refreshDataCallBack;
    var recordVerbiage = ids.length > 1 ? `these ${ids.length} records` : "this record";
    switch (source) {
        case "ServiceRecord":
            friendlySource = "Service Records";
            refreshDataCallBack = getVehicleServiceRecords;
            break;
        case "RepairRecord":
            friendlySource = "Repairs";
            refreshDataCallBack = getVehicleCollisionRecords;
            break;
        case "UpgradeRecord":
            friendlySource = "Upgrades";
            refreshDataCallBack = getVehicleUpgradeRecords;
            break;
        case "TaxRecord":
            friendlySource = "Taxes";
            refreshDataCallBack = getVehicleTaxRecords;
            break;
        case "SupplyRecord":
            friendlySource = "Supplies";
            refreshDataCallBack = getVehicleSupplyRecords;
            break;
        case "NoteRecord":
            friendlySource = "Notes";
            refreshDataCallBack = getVehicleNotes;
            break;
        case "OdometerRecord":
            friendlySource = "Odometer Records";
            refreshDataCallBack = getVehicleOdometerRecords;
            break;
        case "ReminderRecord":
            friendlySource = "Reminders";
            refreshDataCallBack = getVehicleReminders;
            break;
        case "GasRecord":
            friendlySource = "Fuel Records";
            refreshDataCallBack = getVehicleGasRecords;
            break;
        case "PlanRecord":
            friendlySource = "Plan";
            refreshDataCallBack = getVehiclePlanRecords;
            break;
        case "InspectionRecord":
            friendlySource = "Inspection Record";
            refreshDataCallBack = hideInspectionRecordTemplateModal;
            break;
        case "EquipmentRecord":
            friendlySource = "Equipment Records";
            refreshDataCallBack = getVehicleEquipmentRecords;
            break;
    }

    $.get(`/Home/GetVehicleSelector?vehicleId=${GetVehicleId().vehicleId}&importMode=${source}`, function (data) {
        if (data) {
            //prompt user to select a vehicle
            Swal.fire({
                title: 'Duplicate to Vehicle(s)',
                html: data,
                confirmButtonText: 'Duplicate',
                focusConfirm: false,
                preConfirm: () => {
                    //validate
                    var selectedVehicleData = getAndValidateSelectedVehicle();
                    if (selectedVehicleData.hasError) {
                        Swal.showValidationMessage(`You must select a vehicle`);
                    }
                    return { selectedVehicleData }
                },
            }).then(function (result) {
                if (result.isConfirmed) {
                    $.post('/Vehicle/DuplicateRecordsToOtherVehicles', { recordIds: ids, vehicleIds: result.value.selectedVehicleData.ids, importMode: source}, function (data) {
                        if (data.success) {
                            successToast(`${ids.length} Record(s) Duplicated`);
                        } else {
                            errorToast(data.message);
                        }
                    });
                }
            });
        } else {
            errorToast(genericErrorMessage());
        }
    })
}
function insertOdometer(ids, source) {
    if (ids.length == 0) {
        return;
    }
    $("#workAroundInput").show();
    var friendlySource = "";
    var refreshDataCallBack;
    var recordVerbiage = ids.length > 1 ? `these ${ids.length} records` : "this record";
    switch (source) {
        case "ServiceRecord":
            friendlySource = "Service Records";
            refreshDataCallBack = getVehicleServiceRecords;
            break;
        case "RepairRecord":
            friendlySource = "Repairs";
            refreshDataCallBack = getVehicleCollisionRecords;
            break;
        case "UpgradeRecord":
            friendlySource = "Upgrades";
            refreshDataCallBack = getVehicleUpgradeRecords;
            break;
        case "GasRecord":
            friendlySource = "Fuel Records";
            refreshDataCallBack = getVehicleGasRecords;
            break;
    }

    Swal.fire({
        title: "Create Odometer Records?",
        text: `Create Odometer Records based on ${recordVerbiage}?`,
        showCancelButton: true,
        confirmButtonText: "Create",
        confirmButtonColor: "#dc3545"
    }).then((result) => {
        if (result.isConfirmed) {
            $.post('/Vehicle/BulkCreateOdometerRecords', { recordIds: ids, importMode: source }, function (data) {
                if (data.success) {
                    successToast(`${ids.length} Odometer Record(s) Created`);
                    var vehicleId = GetVehicleId().vehicleId;
                    refreshDataCallBack(vehicleId);
                } else {
                    errorToast(data.message);
                    $("#workAroundInput").hide();
                }
            });
        } else {
            $("#workAroundInput").hide();
        }
    });
}
var selectedRow = [];
var isDragging = false;
$(window).on('mouseup', function (e) {
    rangeMouseUp(e);
});
$(window).on('mousedown', function (e) {
    rangeMouseDown(e);
});
$(window).on('keydown', function (e) {
    var userOnInput = $(e.target).is("input") || $(e.target).is("textarea");
    if (!userOnInput) {
        if ((e.ctrlKey || e.metaKey) && e.which == 65) {
            e.preventDefault();
            e.stopPropagation();
            selectAllRows();
            selectAllVehicles();
        }
    }
});
function getCurrentTab() {
    return $(".tab-pane.active.show").attr('id');
}
function selectAllRows() {
    clearSelectedRows();
    $('.vehicleDetailTabContainer .table tbody tr:visible').addClass('table-active');
    $('.vehicleDetailTabContainer .table tbody tr:visible').map((index, elem) => {
        addToSelectedRows($(elem).attr('data-rowId'));
    });
}
function selectAllVehicles() {
    clearSelectedVehicles();
    $('.garage-item:visible').addClass('garage-active');
    $('.garage-item:visible').map((index, elem) => {
        addToSelectedVehicles($(elem).attr('data-rowId'));
    });
}
function rangeMouseDown(e) {
    if (isRightClick(e)) {
        return;
    }
    var contextMenuAction = $(e.target).parents(".table-context-menu > li > .dropdown-item").length > 0 || $(e.target).is(".table-context-menu > li > .dropdown-item") || $(e.target).parents(".garage-context-menu > li > .dropdown-item").length > 0 || $(e.target).is(".garage-context-menu > li > .dropdown-item");
    var selectMode = $("#chkSelectMode").length > 0 ? $("#chkSelectMode").is(":checked") : false;
    if (!(e.ctrlKey || e.metaKey || e.shiftKey || selectMode) && !contextMenuAction) {
        clearSelectedRows();
        clearSelectedVehicles();
    }
    isDragging = true;

    document.documentElement.onselectstart = function () { return false; };
}
function isRightClick(e) {
    if (e.which) {
        return (e.which == 3);
    } else if (e.button) {
        return (e.button == 2);
    }
    return false;
}
function stopEvent() {
    if (isDragging) {
        isDragging = false;
    }
    event.stopPropagation();
}
function rangeMouseUp(e) {
    if (isRightClick(e)) {
        return;
    }
    if ($(".table-context-menu").length > 0) {
        $(".table-context-menu").fadeOut("fast");
    }
    if ($(".garage-context-menu").length > 0) {
        $(".garage-context-menu").fadeOut("fast");
    }
    isDragging = false;
    document.documentElement.onselectstart = function () { return true; };
}
function rangeMouseMove(e) {
    if (isDragging) {
        if (!$(e).hasClass('table-active')) {
            addToSelectedRows($(e).attr('data-rowId'));
            $(e).addClass('table-active');
        }
    }
}
function addToSelectedRows(id) {
    if (selectedRow.findIndex(x => x == id) == -1) {
        selectedRow.push(id);
    }
}
function removeFromSelectedRows(id) {
    var rowIndex = selectedRow.findIndex(x => x == id)
    if (rowIndex != -1) {
        selectedRow.splice(rowIndex, 1);
    }
}
function clearSelectedRows() {
    selectedRow = [];
    $('.table tr').removeClass('table-active');
}
function clearSelectedVehicles() {
    selectedVehicles = [];
    $('.garage-item').removeClass('garage-active');
}
function getDeviceIsTouchOnly() {
    if (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) {
        return true;
    } else {
        return false;
    }
}
function showTableContextMenu(e) {
    if (event != undefined) {
        event.preventDefault();
    }
    if (getDeviceIsTouchOnly()) {
        return;
    }
    if (!$(e).hasClass('table-active')) {
        clearSelectedRows();
        addToSelectedRows($(e).attr('data-rowId'));
        $(e).addClass('table-active');
    }
    $(".table-context-menu").fadeIn("fast");
    determineContextMenuItems();
    $(".table-context-menu").css({
        left: getMenuPosition(event.clientX, 'width', 'scrollLeft'),
        top: getMenuPosition(event.clientY, 'height', 'scrollTop')
    });
}
function determineContextMenuItems() {
    var tableRows = $('.table tbody tr:visible');
    var tableRowsActive = $('.table tr.table-active');
    if (tableRowsActive.length == 1) {
        //only one row selected
        $(".context-menu-active-single").show();
        $(".context-menu-active-multiple").hide();
    } else if (tableRowsActive.length > 1) {
        //multiple rows selected
        $(".context-menu-active-single").hide();
        $(".context-menu-active-multiple").show();
    } else {
        //nothing was selected, bug case.
        $(".context-menu-active-single").hide();
        $(".context-menu-active-multiple").hide();
    }
    if (tableRows.length > 1) {
        $(".context-menu-multiple").show();
        if (tableRows.length == tableRowsActive.length) {
            //all rows are selected, show deselect all button.
            $(".context-menu-deselect-all").show();
            $(".context-menu-select-all").hide();
        } else if (tableRows.length != tableRowsActive.length) {
            //not all rows are selected, show select all button.
            $(".context-menu-select-all").show();
            $(".context-menu-deselect-all").hide();
        }
    } else {
        $(".context-menu-multiple").hide();
    }
    if (GetVehicleId().hasOdometerAdjustment) {
        $(".context-menu-odometer-adjustment").show();
    } else {
        $(".context-menu-odometer-adjustment").hide();
    }
}
function getMenuPosition(mouse, direction, scrollDir) {
    var win = $(window)[direction](),
        scroll = $(window)[scrollDir](),
        menu = $(".table-context-menu")[direction](),
        position = mouse + scroll;

    // opening menu would pass the side of the page
    if (mouse + menu > win && menu < mouse)
        position -= menu;
    return position;
}
function getGarageMenuPosition(mouse, direction, scrollDir) {
    var win = $(window)[direction](),
        scroll = $(window)[scrollDir](),
        menu = $(".garage-context-menu")[direction](),
        position = mouse + scroll;

    // opening menu would pass the side of the page
    if (mouse + menu > win && menu < mouse)
        position -= menu;
    return position;
}
function selectEveryRowInBetween(rowId) {
    if (selectedRow.length == 0) {
        let startRow = $(`[data-rowId='${rowId}'`);
        startRow.addClass('table-active');
        addToSelectedRows(rowId);
    }
    else {
        let lastSelectedRowId = selectedRow[0];
        if (lastSelectedRowId == rowId) {
            clearSelectedRows();
            let startRow = $(`[data-rowId='${lastSelectedRowId}'`);
            startRow.addClass('table-active');
            addToSelectedRows(lastSelectedRowId);
            return;
        }
        clearSelectedRows();
        let startRow = $(`[data-rowId='${lastSelectedRowId}'`);
        startRow.addClass('table-active');
        addToSelectedRows(lastSelectedRowId);
        let startIndex = startRow.index();
        let endIndex = $(`[data-rowId='${rowId}'`).index();
        if (startIndex > endIndex) {
            for (let i = endIndex; i < startIndex; i++) {
                $('.vehicleDetailTabContainer .table tbody tr').eq(i).map((index, elem) => {
                    if ($(elem).is(':visible')) {
                        $(elem).addClass('table-active');
                        addToSelectedRows($(elem).attr('data-rowId'));
                    }
                });
            }
        } else {
            for (let i = endIndex; i > startIndex; i--) {
                $('.vehicleDetailTabContainer .table tbody tr').eq(i).map((index, elem) => {
                    if ($(elem).is(':visible')) {
                        $(elem).addClass('table-active');
                        addToSelectedRows($(elem).attr('data-rowId'));
                    }
                });
            }
        }
    }
}
function handleTableRowClick(e, callBack, rowId) {
    var selectMode = $("#chkSelectMode").length > 0 ? $("#chkSelectMode").is(":checked") : false;
    if (!(event.ctrlKey || event.metaKey || event.shiftKey || selectMode)) {
        callBack(rowId);
    } else if (event.shiftKey) {
        selectEveryRowInBetween($(e).attr('data-rowId'));
    }
    else if (!$(e).hasClass('table-active')) {
        addToSelectedRows($(e).attr('data-rowId'));
        $(e).addClass('table-active');
    } else if ($(e).hasClass('table-active')) {
        removeFromSelectedRows($(e).attr('data-rowId'));
        $(e).removeClass('table-active');
    }
}

function showTableContextMenuForMobile(e, xPosition, yPosition) {
    if (!$(e).hasClass('table-active')) {
        addToSelectedRows($(e).attr('data-rowId'));
        $(e).addClass('table-active');
        shakeTableRow(e);
    } else {
        $(".table-context-menu").fadeIn("fast");
        determineContextMenuItems();
        $(".table-context-menu").css({
            left: getMenuPosition(xPosition, 'width', 'scrollLeft'),
            top: getMenuPosition(yPosition, 'height', 'scrollTop')
        });
    }
}
function shakeTableRow(e) {
    $(e).addClass('tablerow-shake');
    setTimeout(function () { $(e).removeClass('tablerow-shake'); }, 1200)
}
var rowTouchTimer;
var rowTouchDuration = 800;
function detectRowLongTouch(sender) {
    var touchX = event.touches[0].clientX;
    var touchY = event.touches[0].clientY;
    if (!rowTouchTimer) {
        rowTouchTimer = setTimeout(function () { showTableContextMenuForMobile(sender, touchX, touchY); detectRowTouchEndPremature(sender); }, rowTouchDuration);
    }
}
function detectRowTouchEndPremature(sender) {
    if (rowTouchTimer) {
        clearTimeout(rowTouchTimer);
        rowTouchTimer = null;
    }
}
function handleSupplyAddCostKeyDown(event) {
    handleSwalEnter(event);
    interceptDecimalKeys(event);
}
function replenishSupplies() {
    Swal.fire({
        title: 'Replenish Supplies',
        html: `
                            <input type="text" id="inputSupplyAddQuantity" class="swal2-input" placeholder="Quantity" onkeydown="interceptDecimalKeys(event)" onkeyup="fixDecimalInput(this, 2)">
                            <br />
                            <input type="text" id="inputSupplyAddCost" class="swal2-input" placeholder="Cost" onkeydown="handleSupplyAddCostKeyDown(event)" onkeyup="fixDecimalInput(this, 2)">
                            <br />
                            <span class='small'>leave blank to use unit cost calculation</span>
              `,
        confirmButtonText: 'Replenish',
        focusConfirm: false,
        preConfirm: () => {
            const replquantity = globalParseFloat($("#inputSupplyAddQuantity").val());
            const replcost = $("#inputSupplyAddCost").val();
            const parsedReplCost = globalParseFloat(replcost);
            var quantitybeforeRepl = globalParseFloat($('#supplyRecordQuantity').val());
            if (isNaN(replquantity) || (replcost.trim() != '' && isNaN(parsedReplCost))) {
                Swal.showValidationMessage(`Please enter a valid quantity and cost`);
            } else if (replcost.trim() == '' && (isNaN(quantitybeforeRepl) || quantitybeforeRepl == 0)) {
                Swal.showValidationMessage(`Unable to use unit cost calculation, please provide cost`);
            }
            return { replquantity, replcost, parsedReplCost }
        },
    }).then(function (result) {
        if (result.isConfirmed) {
            var replenishedCost = result.value.replcost;
            var parsedReplenishedCost = result.value.parsedReplCost;
            var replenishedQuantity = result.value.replquantity;
            var currentCost = globalParseFloat($('#supplyRecordCost').val())
            if (isNaN(currentCost)) {
                currentCost = 0;
            }
            var currentQuantity = globalParseFloat($('#supplyRecordQuantity').val());
            if (isNaN(currentQuantity)) {
                currentQuantity = 0;
            }
            var newQuantity = currentQuantity + replenishedQuantity;
            if (replenishedCost.trim() == '' && currentCost > 0 && currentQuantity > 0) {

                var unitCost = currentCost / currentQuantity;
                var newCost = newQuantity * unitCost;
                //set text fields.
                $('#supplyRecordCost').val(globalFloatToString(newCost.toFixed(3).toString()));
                $('#supplyRecordQuantity').val(globalFloatToString(newQuantity.toFixed(3).toString()));
            } else {
                var newCost = currentCost + parsedReplenishedCost;
                //set text fields.
                $('#supplyRecordCost').val(globalFloatToString(newCost.toFixed(3).toString()));
                $('#supplyRecordQuantity').val(globalFloatToString(newQuantity.toFixed(3).toString()));
            }
        }
    });
}
function showTableColumns(e, tabName) {
    //logic for extra field since we dont hardcode the data-column type
    var showColumn = $(e).is(':checked');
    var columnName = $(e).attr('data-column-toggle');
    if (showColumn) {
        $(`[data-column='${columnName}']`).show();
    } else {
        $(`[data-column='${columnName}']`).hide();
    }
    saveUserColumnPreferences(tabName);
}
function searchTableRows(tabName) {
    Swal.fire({
        title: 'Search Records',
        html: `
                            <input type="text" id="inputSearch" class="swal2-input" placeholder="Keyword" onkeydown="handleSwalEnter(event)">
                            `,
        confirmButtonText: 'Search',
        focusConfirm: false,
        preConfirm: () => {
            const searchString = $("#inputSearch").val();
            return { searchString }
        },
    }).then(function (result) {
        if (result.isConfirmed) {
            var rowData = $(`#${tabName} table tbody tr`);
            var filteredRows = $(`#${tabName} table tbody tr td:containsNC('${result.value.searchString}')`).parent();
            var splitSearchString = result.value.searchString.split('=');
            if (result.value.searchString.includes('=') && splitSearchString.length == 2) {
                //column specific search.
                //get column index
                var columns = $(`#${tabName} table th`).toArray().map(x => x.innerText);
                var columnName = splitSearchString[0];
                var colSearchString = splitSearchString[1];
                var colIndex = columns.findIndex(x => x == columnName) + 1;
                filteredRows = $(`#${tabName} table tbody tr td:nth-child(${colIndex}):containsNC('${colSearchString}')`).parent();
            }
            if (result.value.searchString.trim() == '') {
                rowData.removeClass('override-hide');
            } else {
                rowData.addClass('override-hide');
                filteredRows.removeClass('override-hide');
            }
            $(".tagfilter.bg-primary").addClass('bg-secondary').removeClass('bg-primary');
            updateAggregateLabels();
        }
    });
}
function loadUserColumnPreferences(columns, order) {
    if (columns.length == 0) {
        //user has no preference saved, reset to default
        return;
    }
    //uncheck all columns
    $(".col-visible-toggle").prop("checked", false);
    //hide all columns
    $('[data-column]').hide();
    //toggle visibility of each column
    columns.map(x => {
        var defaultColumn = $(`[data-column-toggle='${x}'].col-visible-toggle`);
        if (defaultColumn.length > 0) {
            defaultColumn.prop("checked", true); 
        }
        $(`[data-column='${x}']`).show();
    });
    order.map((x, y) => {
        //re-order items in menu
        var itemToMove = $(`[data-column-toggle='${x}'].col-visible-toggle`).closest('.dropdown-item');
        var itemCurrentlyInPosition = $('.dropdown-item[draggable="true"]')[y];
        if (itemToMove != undefined && itemToMove.length > 0 && itemCurrentlyInPosition != undefined) {
            itemToMove.insertBefore(itemCurrentlyInPosition);
        }
        //re-order table columns
        $(`[data-column='${x}']`).css('order', y);
    });
}
function saveUserColumnPreferences(importMode) {
    var visibleColumns = $('.col-visible-toggle:checked').map((index, elem) => $(elem).attr('data-column-toggle')).toArray();
    var columnOrder = [];
    var sortedOrderedColumns = $("ul.dropdown-menu > li[draggable='true']").toArray().sort((a, b) => {
        var currentVal = $(a).css("order");
        var nextVal = $(b).css("order");
        return currentVal - nextVal;
    });
    sortedOrderedColumns.map(elem => {
        var columnOrderName = $(elem).find('.col-visible-toggle').attr("data-column-toggle");
        if (columnOrderName != null && columnOrderName != undefined) {
            columnOrder.push(columnOrderName);
        }
    });
    var columnPreference = {
        tab: importMode,
        visibleColumns: visibleColumns,
        columnOrder: columnOrder
    };
    $.post('/Vehicle/SaveUserColumnPreferences', { columnPreference: columnPreference }, function (data) {
        if (!data) {
            errorToast(genericErrorMessage());
        }
    });
}
function copyToClipboard(e) {
    var textToCopy = e.textContent.trim();
    navigator.clipboard.writeText(textToCopy);
    successToast("Copied to Clipboard");
}
function noPropagation() {
    event.stopPropagation();
}
var checkExist;
var elemsToCheck = [];
function waitForElement(element, callBack, callBackParameter) {
    //if element already exists
    if ($(`${element}`).length) {
        callBack(callBackParameter);
        return;
    }
    //element does not exist, add to list
    elemsToCheck.push({
        element: element,
        callBack: callBack,
        callBackParameter: callBackParameter
    });
    checkExist = setInterval(function () {
        console.log(`Elems to check: ${elemsToCheck.length}`);
        let elemsToRemove = [];
        elemsToCheck.map(x => {
            if ($(`${x.element}`).length) {
                callBack(x.callBackParameter);
                elemsToRemove.push(x);
            }
        });
        elemsToCheck = elemsToCheck.filter(x => !elemsToRemove.find(y => y.element == x.element && y.callBack == x.callBack));
        console.log(`Elems remaining: ${elemsToCheck.length}`);
        if (elemsToCheck.length == 0) {
            clearInterval(checkExist);
        }
    }, 100); // check every 100ms
}
function bindModalInputChanges(modalName) {
    //bind text inputs
    $(`#${modalName} input[type='text'], #${modalName} input[type='number'], #${modalName} textarea`).off('input').on('input', function (e) {
        $(e.currentTarget).attr('data-changed', true);
    });
    $(`#${modalName} select, #${modalName} input[type='checkbox']`).off('input').on('input', function (e) {
        $(e.currentTarget).attr('data-changed', true);
    });
}
function handleModalPaste(e) {
    let recordType = getUploaderId().uploaderId;
    let clipboardFiles = e.clipboardData.files;
    let acceptableFileFormats = $(`#${recordType}`).attr("accept");
    let acceptableFileFormatsArray = acceptableFileFormats.split(',');
    let acceptableFiles = new DataTransfer();
    if (clipboardFiles.length > 0) {
        for (var x = 0; x < clipboardFiles.length; x++) {
            if (acceptableFileFormats != "*") {
                var fileExtension = `.${clipboardFiles[x].name.split('.').pop()}`;
                if (acceptableFileFormatsArray.includes(fileExtension)) {
                    acceptableFiles.items.add(clipboardFiles[x]);
                }
            } else {
                acceptableFiles.items.add(clipboardFiles[x]);
            }
        }
        $(`#${recordType}`)[0].files = acceptableFiles.files;
        $(`#${recordType}`).trigger('change');
    }
}
function handleEnter(e) {
    if ((event.ctrlKey || event.metaKey) && event.which == 13) {
        var saveButton = $(e).parent().find(".modal-footer .btn-primary:not('.d-none')");
        if (saveButton.length > 0) {
            saveButton.first().trigger('click');
        }
    }
}
function handleSwalEnter(e) {
    if (e.which == 13) {
        Swal.clickConfirm();
    }
}
function togglePasswordVisibility(elem) {
    var passwordField = $(elem).parent().siblings("input");
    var passwordButton = $(elem).find('.bi');
    if (passwordField.attr("type") == "password") {
        passwordField.attr("type", "text");
        passwordButton.removeClass('bi-eye');
        passwordButton.addClass('bi-eye-slash');
    } else {
        passwordField.attr("type", "password");
        passwordButton.removeClass('bi-eye-slash');
        passwordButton.addClass('bi-eye');
    }
}
var tableColumnDragToReorder = undefined;
function handleTableColumnDragStart(e) {
    tableColumnDragToReorder = $(e.target).closest('.dropdown-item');
    //clear out order attribute.
    $("ul.dropdown-menu > li[draggable='true']").map((index, elem) => {
        $(elem).css('order', 0);
    })
}
function handleTableColumnDragOver(e) {
    if (tableColumnDragToReorder == undefined || tableColumnDragToReorder == "") {
        return;
    }
    var potentialDropTarget = $(e.target).closest('.list-group-item').find('.col-visible-toggle').attr("data-column-toggle");
    var draggedTarget = tableColumnDragToReorder.find('.col-visible-toggle').attr("data-column-toggle");
    if (draggedTarget != potentialDropTarget) {
        var targetObj = $(e.target).closest('.dropdown-item');
        var draggedOrder = tableColumnDragToReorder.index();
        var targetOrder = targetObj.index();
        if (draggedOrder < targetOrder) {
            tableColumnDragToReorder.insertAfter(targetObj);
        } else {
            tableColumnDragToReorder.insertBefore(targetObj);
        }
    }
    else {
        event.preventDefault();
    }
}
function handleTableColumnDragEnd(tabName) {
    $("ul.dropdown-menu > li[draggable='true']").map((index, elem) => {
        $(elem).css('order', $(elem).index());
        var columnName = $(elem).find('.col-visible-toggle').attr('data-column-toggle');
        $(`[data-column='${columnName}']`).css('order', $(elem).index());
    });
    saveUserColumnPreferences(tabName);
    tableColumnDragToReorder = undefined;
    if (isDragging) {
        isDragging = false;
    }
}

function callBackOnEnter(event, callBack) {
    if (event.keyCode == 13) {
        callBack();
    }
}

function populateLocationField(fieldName) {
    let populateLocationFieldCallBack = (position) => {
        $(`#${fieldName}`).val(`${position.coords.latitude},${position.coords.longitude}`)
    };
    let populateLocationFieldErrorCallBack = (errMsg) => {
        if (errMsg && errMsg.code) {
            switch (errMsg.code) {
                case 1:
                    errorToast(errMsg.message);
                    break;
                case 2:
                    errorToast("Location Unavailable");
                    break;
            }
        }
    };
    if (navigator.geolocation) {
        try {
            navigator.geolocation.getCurrentPosition(populateLocationFieldCallBack, populateLocationFieldErrorCallBack, { maximumAge: 1000, timeout: 4000, enableHighAccuracy: true });
        } catch (err) {
            errorToast('Location Services not Enabled');
        }
    }
}
function toggleUploadFileBrowser() {
    let uploaderId = getUploaderId().uploaderId;
    $(`#${uploaderId}`).trigger('click');
}
function handlePotentialFileDrop(event) {
    event.preventDefault();
    $('.lubelogger-uploader').addClass('solid');
}
function handleNoFileDrop(event) {
    event.preventDefault();
    $('.lubelogger-uploader').removeClass('solid');
}
function handleEndFileDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    $('.lubelogger-uploader').removeClass('solid');
    let recordType = getUploaderId().uploaderId;
    let clipboardFiles = event.dataTransfer.files;
    let acceptableFileFormats = $(`#${recordType}`).attr("accept");
    let acceptableFileFormatsArray = acceptableFileFormats.split(',');
    let acceptableFiles = new DataTransfer();
    if (clipboardFiles.length > 0) {
        for (var x = 0; x < clipboardFiles.length; x++) {
            if (acceptableFileFormats != "*") {
                var fileExtension = `.${clipboardFiles[x].name.split('.').pop()}`;
                if (acceptableFileFormatsArray.includes(fileExtension)) {
                    acceptableFiles.items.add(clipboardFiles[x]);
                }
            } else {
                acceptableFiles.items.add(clipboardFiles[x]);
            }
        }
        $(`#${recordType}`)[0].files = acceptableFiles.files;
        $(`#${recordType}`).trigger('change');
    }
}
function bindNavBarResize() {
    let resizeObserver = new ResizeObserver((elems) => {
        let targetElem = $(elems[0].target);
        checkNavBarOverflow();
    });
    resizeObserver.observe(document.querySelector('.lubelogger-navbar'));
}
function checkNavBarOverflow() {
    //check height
    $('.lubelogger-navbar > .lubelogger-tab > .nav-item').show();
    $('.nav-item-more > ul > li').hide(); //hide collapsed items
    //check if icons loaded
    let iconWidth = `${$('.lubelogger-navbar > .lubelogger-tab > .nav-item .bi').width()}px`;
    let iconFontSize = $('.lubelogger-navbar > .lubelogger-tab > .nav-item .bi').css('font-size');
    const removeNavbarItems = () => {
        let navbarHeight = $('.lubelogger-navbar').height();
        if (navbarHeight > 48) {
            //get all elems in the nav
            let sortedElems = $('.lubelogger-navbar > .lubelogger-tab > .nav-item:visible:not(".nav-item-persist")').toArray().sort((a, b) => {
                let orderA = $(a).css('order');
                let orderB = $(b).css('order');
                return orderA - orderB;
            });
            for (let i = sortedElems.length - 1; i > -1; i--) {
                navbarHeight = $('.lubelogger-navbar').height();
                if (navbarHeight > 48) {
                    $(sortedElems[i]).hide(); //hide elem.
                    let hiddenButtonId = $(sortedElems[i]).find('button').attr('id');
                    let buttonToShow = $(`.nav-item-more > ul > li > #${hiddenButtonId}`).closest('li');
                    buttonToShow.show();
                } else {
                    break;
                }
            }
        } else {
            $('.nav-item-more').hide();
        }
    }
    if (iconWidth != iconFontSize) {
        setTimeout(() => { checkNavBarOverflow(); }, 500);
    } else {
        removeNavbarItems()
    }
}
function openAttachmentPreview(fileName, fileLocation) {
    $.get('/Files/PreviewFile', { fileName: fileName, fileLocation: fileLocation }, function (data) {
        $('#attachmentPreviewModalContent').html(data);
        $('#attachmentPreviewModal').modal('show');
    });
}
function closeAttachmentPreview() {
    $('#attachmentPreviewModal').modal('hide');
}
function setBrowserHistory(param, val) {
    let currentParams = new URLSearchParams(window.location.search);
    //early return if the param already matches the val.
    if (currentParams.get(param) == val && val != '') {
        return;
    }
    if (val == '') {
        currentParams.delete(param);
    } else {
        currentParams.set(param, val);
    }
    let updatedURL = `${window.location.origin}${window.location.pathname}?${currentParams.toString()}`;
    window.history.pushState({}, '', updatedURL);
}
function getTabNameForURL(tabName) {
    return tabName.toLowerCase().split('-')[0];
}
function getTabNameFromURL(defaultValue) {
    let currentParams = new URLSearchParams(window.location.search);
    let currentTab = currentParams.get('tab');
    if (currentTab == null || currentTab == undefined || currentTab == '') {
        return `${defaultValue.toLowerCase()}-tab`;
    } else {
        return `${currentTab}-tab`;
    }
}
function stretchedLinkClick(e) {
    let closestCheckElem = $(e).closest('.form-check').find('.form-check-input');
    if (closestCheckElem.prop('checked')) {
        closestCheckElem.prop('checked', false).trigger('change');
    } else {
        closestCheckElem.prop('checked', true).trigger('change');
    }
}
function clearModalContentOnHide(modalElem) {
    modalElem.off('hidden.bs.modal').on('hidden.bs.modal', () => {
        modalElem.find('.modal-content').html('');
    });
}
function handleAttachmentCopyLink(e) {
    event.stopPropagation();
    event.preventDefault();
    let textToCopy = $(e).attr('data-link');
    navigator.clipboard.writeText(textToCopy);
    successToast("Copied Link to Clipboard");
}
function isOperationResponse(result) {
    //checks if response from controller is operationresponse
    if (result.success != undefined && result.message != undefined) {
        if (!result.success) {
            errorToast(result.message);
        }
        return true;
    }
}
function toggleSelectMode() {
    $('#chkSelectMode').trigger('click');
}
function checkSelectModeToggle() {
    if ($('#chkSelectMode').is(':checked')) {
        $('.select-mode-toggle').removeClass('btn-outline-secondary');
        $('.select-mode-toggle').addClass('btn-primary');
    } else {
        $('.select-mode-toggle').removeClass('btn-primary');
        $('.select-mode-toggle').addClass('btn-outline-secondary');
    }
}
function showDropDownForRecordNav(sender) {
    $(sender).off('hide.bs.dropdown');
    let tableRowsActive = $('.table tr.table-active');
    let siblingContextMenu = $('.lubelogger-record-nav .record-dropdown');
    if (!siblingContextMenu.hasClass('show')) {
        return;
    }
    //clear off any existing items
    if (siblingContextMenu.find('li').length > 0) {
        siblingContextMenu.find('li').remove();
    }
    if (tableRowsActive.length == 0) {
        //clone menu items
        let storedMenuItems = $('.lubelogger-record-add .record-dropdown > li');
        storedMenuItems.map((index, elem) => {
            siblingContextMenu.append($(elem));
        });
        $(sender).on('hide.bs.dropdown', () => {
            if (siblingContextMenu.find('li').length > 0) {
                siblingContextMenu.find('li').map((index, elem) => {
                    $('.lubelogger-record-add .record-dropdown').append($(elem));
                })
            } else {
                storedMenuItems.map((index, elem) => {
                    $('.lubelogger-record-add .record-dropdown').append($(elem));
                })
            }
        });
    } else {
        determineContextMenuItems();
        let storedMenuItems = $('.table-context-menu > li').clone();
        storedMenuItems.map((index, elem) => {
            siblingContextMenu.append($(elem));
        });
        $(sender).on('hide.bs.dropdown', () => {
            siblingContextMenu.find('li').remove();
        });
    }
}

function triggerInnerCheckbox(sender, e) {
    if ($(e.target).is('input')) {
        return;
    }
    let checkbox = $(sender).find('input');
    if (checkbox.length > 0) {
        checkbox.prop('checked', !checkbox.prop('checked'));
        checkbox.trigger('change');
    }
}

function checkQueryParams(elemToAwait, callBack, param) {
    let currentParams = new URLSearchParams(window.location.search);
    let paramData = currentParams.get(param);
    if (paramData != null && paramData != undefined) {
        waitForElement(elemToAwait, callBack, paramData);
        setBrowserHistory(param, '');
    }
}

async function setupEventHub(groupName, callBack, callBackParam) {
    if (!getGlobalConfig().webSocketEnabled) {
        return;
    }
    //initialize signalr
    let eventHubUrl = '/api/ws';
    await resetEventHub();
    try {
        eventHubConn = new signalR.HubConnectionBuilder().withUrl(eventHubUrl).build();
        eventHubConn.off("ReceiveChangeForAllVehicles");
        eventHubConn.on("ReceiveChangeForAllVehicles", () => {
            if ($('.modal.show').length == 0) { //only perform update if no modal is actively being shown.
                setDebounce(() => {
                    callBack(callBackParam);
                });
            }
        });
        await eventHubConn.start().then(() => {
            eventHubConn.invoke("JoinGroup", groupName);
        });
    }
    catch (err) {
        console.log(err);
    }
}

async function resetEventHub() {
    if (eventHubConn != undefined) {
        await eventHubConn.stop();
        eventHubConn = undefined;
    }
}

function bindTabEvents(tab) {
    switch (tab) {
        case "servicerecord-tab":
            checkQueryParams('#serviceRecordModalContent', showEditServiceRecordModal, 'id');
            checkQueryParams('#serviceRecordModalContent', showAddServiceRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleServiceRecords, GetVehicleId().vehicleId);
            break;
        case "notes-tab":
            checkQueryParams('#noteModalContent', showEditNoteModal, 'id');
            checkQueryParams('#noteModalContent', showAddNoteModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleNotes, GetVehicleId().vehicleId);
            break;
        case "gas-tab":
            checkQueryParams('#gasRecordModalContent', showEditGasRecordModal, 'id');
            checkQueryParams('#gasRecordModalContent', showAddGasRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleGasRecords, GetVehicleId().vehicleId);
            break;
        case "accident-tab":
            checkQueryParams('#collisionRecordModalContent', showEditCollisionRecordModal, 'id');
            checkQueryParams('#collisionRecordModalContent', showAddCollisionRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleCollisionRecords, GetVehicleId().vehicleId);
            break;
        case "tax-tab":
            checkQueryParams('#taxRecordModalContent', showEditTaxRecordModal, 'id');
            checkQueryParams('#taxRecordModalContent', showAddTaxRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleTaxRecords, GetVehicleId().vehicleId);
            break;
        case "report-tab":
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleReport, GetVehicleId().vehicleId);
            break;
        case "garage-tab":
            setupEventHub(`kiosk`, loadGarage, '');
            break;
        case "settings-tab":
            break;
        case "calendar-tab":
            setupEventHub(`kiosk`, getVehicleCalendarEvents, '');
            break;
        case "reminder-tab":
            checkQueryParams('#reminderRecordModalContent', showEditReminderRecordModal, 'id');
            checkQueryParams('#reminderRecordModalContent', showAddReminderModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleReminders, GetVehicleId().vehicleId);
            break;
        case "upgrade-tab":
            checkQueryParams('#upgradeRecordModalContent', showEditUpgradeRecordModal, 'id');
            checkQueryParams('#upgradeRecordModalContent', showAddUpgradeRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleUpgradeRecords, GetVehicleId().vehicleId);
            break;
        case "supply-tab":
            checkQueryParams('#supplyRecordModalContent', showEditSupplyRecordModal, 'id');
            checkQueryParams('#supplyRecordModalContent', showAddSupplyRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleSupplyRecords, GetVehicleId().vehicleId);
            break;
        case "plan-tab":
            checkQueryParams('#planRecordModalContent', showEditPlanRecordModal, 'id');
            checkQueryParams('#planRecordModalContent', showAddPlanRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehiclePlanRecords, GetVehicleId().vehicleId);
            break;
        case "odometer-tab":
            checkQueryParams('#odometerRecordModalContent', showEditOdometerRecordModal, 'id');
            checkQueryParams('#odometerRecordModalContent', showAddOdometerRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleOdometerRecords, GetVehicleId().vehicleId);
            break;
        case "inspection-tab":
            checkQueryParams('#inspectionRecordModalContent', showEditInspectionRecordModal, 'id');
            checkQueryParams('#inspectionRecordModalContent', useInspectionRecordTemplate, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleInspectionRecords, GetVehicleId().vehicleId);
            break;
        case "equipment-tab":
            checkQueryParams('#equipmentRecordModalContent', showEditEquipmentRecordModal, 'id');
            checkQueryParams('#equipmentRecordModalContent', showAddEquipmentRecordModal, 'add');
            setupEventHub(`vehicleId_${GetVehicleId().vehicleId}`, getVehicleEquipmentRecords, GetVehicleId().vehicleId);
            break;
    }
}

function createQR(param, val) {
    let currentParams = new URLSearchParams(window.location.search);
    currentParams.set(param, val);
    let urlToRender = `${window.location.origin}${window.location.pathname}?${currentParams.toString()}`;
    let qr = qrcode(0, 'M');
    qr.addData(urlToRender);
    qr.make();
    let svgData = qr.createSvgTag();
    Swal.fire({
        title: "QR Code",
        html: `<div class='qr-container'>${svgData}</div>`,
        confirmButtonText: 'Download',
        showCancelButton: true
    }).then(function (result) {
        if (result.isConfirmed) {
            downloadQR();
        }
    });
}
function downloadQR() {
    let svgElement = $(".qr-container").find('svg')[0];
    let parentContainer = $('.qr-container');
    let svgData = new XMLSerializer().serializeToString(svgElement);
    let svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    let url = URL.createObjectURL(svgBlob);
    let img = new Image();
    let canvas = document.createElement("canvas");
    img.src = url;
    img.onload = function () {
        let targetWidth = 500;
        let targetHeight = 500;
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        canvas.getContext('2d').drawImage(img, 0, 0, targetWidth, targetHeight);
        let pngDataUrl = canvas.toDataURL('image/png');
        let downloadLink = document.createElement('a');
        downloadLink.href = pngDataUrl;
        let downloadFileName = new Date().getTime();
        downloadLink.download = `qr_${downloadFileName}.png`;
        downloadLink.click();
        URL.revokeObjectURL(url);
    };
}

function handleDualRangeSlider(e) {
    let isMinSlider = $(e).attr('data-handle') == 'min';
    let dualRange = $(e).closest('.dual-range');
    let minSlider = dualRange.find('[data-handle="min"]');
    let maxSlider = dualRange.find('[data-handle="max"]');
    let sliderMin = parseInt(dualRange.attr('data-min')) || 0;
    let sliderMax = parseInt(dualRange.attr('data-max')) || 100;
    let maxRangeValue = parseInt(maxSlider.val());
    let minRangeValue = parseInt(minSlider.val());
    let rangePadding = 2;
    let maxRangeLimit = Math.max(sliderMin, maxRangeValue - rangePadding);
    let minRangeLimit = Math.min(sliderMax, minRangeValue + rangePadding);
    let rangeHighlight = dualRange.find('.dual-range-highlight');
    if (isMinSlider) {
        if (minRangeValue >= maxRangeLimit) {
            minRangeValue = maxRangeLimit;
            minSlider.val(minRangeValue);
        }
        minSlider.addClass('dual-range-top');
        maxSlider.removeClass('dual-range-top');
    } else {
        if (maxRangeValue <= minRangeLimit) {
            maxRangeValue = minRangeLimit;
            maxSlider.val(maxRangeValue);
        }
        minSlider.removeClass('dual-range-top');
        maxSlider.addClass('dual-range-top');
    }
    // Keep the movable handle on top when both handles are pinned at an extreme.
    if (maxRangeValue >= sliderMax && minRangeValue >= sliderMax - rangePadding) {
        minSlider.addClass('dual-range-top');
        maxSlider.removeClass('dual-range-top');
    } else if (minRangeValue <= sliderMin && maxRangeValue <= sliderMin + rangePadding) {
        minSlider.removeClass('dual-range-top');
        maxSlider.addClass('dual-range-top');
    }
    //update range highlight
    rangeHighlight.css('left', (minRangeValue + '%'));
    rangeHighlight.css('width', (Math.max(0, maxRangeValue - minRangeValue) + '%'));
    //update labels
    let minRangeLabel = $(e).closest('.dual-range-container').find('[data-range-label="min"]');
    let maxRangeLabel = $(e).closest('.dual-range-container').find('[data-range-label="max"]');
    minRangeLabel.text(`${minSlider.val()}%`);
    maxRangeLabel.text(`${maxSlider.val()}%`);
}
function removeVehicleThumbnail() {
    uploadedFile = "";
    $("#inputImageReplaceLabel").addClass('d-none');
    $("#inputImageUploadLabel").removeClass('d-none');
}
function hideActiveModal() {
    let activeModal = $(".modal.show");
    if (activeModal.length > 0) {
        activeModal.modal('hide');
    }
}