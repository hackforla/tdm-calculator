UPDATE CalculationRule SET
    name = N'Assessor Parcel Number (APN/AIN)',
    description = REPLACE(
        REPLACE(description, N'AIN/APN(s)', N'APN/AIN(s)'),
        N'Identification number', N'Parcel number'
    )
WHERE code = 'APN';
