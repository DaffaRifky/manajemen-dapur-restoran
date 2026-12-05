CREATE UNIQUE INDEX "Restaurant_name_lower_key" ON "Restaurant" (LOWER("name"));

CREATE UNIQUE INDEX "User_username_lower_key" ON "User" (LOWER("username"));

CREATE UNIQUE INDEX "User_email_lower_key" ON "User" (LOWER("email"));