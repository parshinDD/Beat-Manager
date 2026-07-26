function noop() {
    return undefined;
}

noop.default = noop;

module.exports = noop;
module.exports.default = noop;
module.exports.parsePhoneNumberFromString = noop;
module.exports.parsePhoneNumber = noop;
module.exports.parsePhoneNumberWithError = noop;
module.exports.isValidPhoneNumber = () => false;
module.exports.isPossiblePhoneNumber = () => false;
module.exports.validatePhoneNumberLength = () => 'INVALID_COUNTRY';
module.exports.findPhoneNumbers = () => [];
module.exports.AsYouType = class AsYouType {
    input() {
        return '';
    }

    getNumber() {
        return undefined;
    }
};
module.exports.PhoneNumberMatcher = class PhoneNumberMatcher {
    hasNext() {
        return false;
    }

    next() {
        return undefined;
    }
};
