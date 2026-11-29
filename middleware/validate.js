export const validate = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const firstIssue = result.error?.issues?.[0] || result.error?.errors?.[0];
            return res.status(400).json({
                success: false,
                message: firstIssue?.message || "Validation failed"
            });
        }

        next();
    };
};