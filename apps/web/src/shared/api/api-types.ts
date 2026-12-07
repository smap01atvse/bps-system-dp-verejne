export interface paths {
    "/inspections/{id}/reviews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getReportReviews"];
        put?: never;
        post: operations["reviewReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/service-cases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listServiceCases"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/service-inspections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listServiceInspections"];
        put?: never;
        post: operations["submitServiceInspection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/plants/{id}/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listNotifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notices": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listNotices"];
        put?: never;
        post: operations["createNotice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/notices/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateNotice"];
        trace?: never;
    };
    "/reporting": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getReporting"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/exports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listExports"];
        put?: never;
        post: operations["createExport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/exports/{id}/download": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["downloadExport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/exports/{id}/sharepoint": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["sendExportToSharePoint"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sharepoint-deliveries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listSharePointDeliveries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/executions/{id}/device-verifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getDeviceVerifications"];
        put?: never;
        post: operations["verifyDeviceQr"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices/{id}/resources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getDeviceResources"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices/{id}/files": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["addDeviceFile"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices/{id}/documents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["addDeviceDocument"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/field-files/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getFieldFile"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAudit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tasks/{id}/results": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTaskResults"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tasks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTasks"];
        put?: never;
        post: operations["createTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tasks/{id}/tomorrow": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["scheduleTaskTomorrow"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tasks/{id}/versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTaskVersions"];
        put?: never;
        post: operations["publishTaskVersion"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/tasks/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["previewTaskDates"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/plants/{id}/inspections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["submitInspection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inspections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listInspections"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inspections/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getInspection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices/{id}/readings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listDeviceReadings"];
        put?: never;
        post: operations["createDeviceReading"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/readings/{id}/corrections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["correctDeviceReading"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/executions/{id}/results": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["saveExecutionResults"];
        trace?: never;
    };
    "/executions/{id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["completeExecution"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/executions/{id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["reopenExecution"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/plants/{id}/plan": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getDailyPlan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/task-groups/{id}/executions/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["startGroupExecution"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/executions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getExecution"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listDevices"];
        put?: never;
        post: operations["createDevice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/devices/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateDevice"];
        trace?: never;
    };
    "/task-groups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTaskGroups"];
        put?: never;
        post: operations["createTaskGroup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/task-groups/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateTaskGroup"];
        trace?: never;
    };
    "/task-groups/{id}/assignments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAssignments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/task-groups/{id}/performers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listPerformers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/task-groups/{id}/assignment-range": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["replaceAssignmentRange"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/plants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listPlants"];
        put?: never;
        post: operations["createPlant"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/plants/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updatePlant"];
        trace?: never;
    };
    "/locations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listLocations"];
        put?: never;
        post: operations["createLocation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/locations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateLocation"];
        trace?: never;
    };
    "/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listUsers"];
        put?: never;
        post: operations["createUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateUser"];
        trace?: never;
    };
    "/users/{id}/plants/{plantId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateMembership"];
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: never;
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getReportReviews: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        canReview: boolean;
                        restricted?: boolean;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            inspectionId: string;
                            revision: number;
                            state: string;
                            comment: string;
                            /** Format: uuid */
                            actorId: string;
                            actorName: string;
                            createdAt: string;
                            assessments: {
                                /** Format: uuid */
                                occurrenceId: string;
                                /** @enum {string} */
                                outcome: "OK" | "MINOR" | "MAJOR" | "INFO";
                                /** @default  */
                                comment: string;
                                /**
                                 * @default NONE
                                 * @enum {string}
                                 */
                                serviceMode: "NONE" | "INTERNAL" | "EXTERNAL";
                            }[];
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    reviewReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    id: string;
                    expectedRevision: number;
                    /** @enum {string} */
                    state: "REVIEWED" | "ARCHIVED";
                    /** @default  */
                    comment: string;
                    assessments: {
                        /** Format: uuid */
                        occurrenceId: string;
                        /** @enum {string} */
                        outcome: "OK" | "MINOR" | "MAJOR" | "INFO";
                        /** @default  */
                        comment: string;
                        /**
                         * @default NONE
                         * @enum {string}
                         */
                        serviceMode: "NONE" | "INTERNAL" | "EXTERNAL";
                    }[];
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listServiceCases: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        inspectionId: string;
                        /** Format: uuid */
                        occurrenceId: string;
                        /** Format: uuid */
                        reviewId: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        /** @enum {string} */
                        severity: "MINOR" | "MAJOR";
                        /** @enum {string} */
                        serviceMode: "INTERNAL" | "EXTERNAL";
                        note: string;
                        state: string;
                        version: number;
                        createdAt: string;
                        title: string;
                        deviceName: string;
                        reporterName: string;
                        operatorValue: string;
                        canRepair: boolean;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listServiceInspections: {
        parameters: {
            query: {
                plantId: string;
                page?: number;
                inspectionId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        page: number;
                        total: number;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            /** Format: uuid */
                            actorId: string;
                            actorName: string;
                            createdAt: string;
                            items: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                faultId: string;
                                /** Format: uuid */
                                reviewId: string;
                                faultVersion: number;
                                severity: string;
                                serviceMode: string;
                                reviewNote: string;
                                repaired: boolean;
                                note: string;
                                title: string;
                                deviceName: string;
                            }[];
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    submitServiceInspection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    id: string;
                    /** Format: uuid */
                    plantId: string;
                    items: {
                        /** Format: uuid */
                        faultId: string;
                        expectedVersion: number;
                        repaired: boolean;
                        note: string;
                    }[];
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listNotifications: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        eventId: string;
                        kind: string;
                        state: string;
                        attempts: number;
                        lastError: string | null;
                        createdAt: string;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listNotices: {
        parameters: {
            query: {
                plantId: string;
                archive?: "true" | "false";
                page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        canManage: boolean;
                        page: number;
                        hasMore: boolean;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            deviceId: string | null;
                            title: string;
                            text: string;
                            /** @enum {string} */
                            priority: "INFO" | "WARNING" | "URGENT";
                            /** @enum {string} */
                            state: "DRAFT" | "PUBLISHED" | "ARCHIVED";
                            validFrom: string;
                            validUntil: string | null;
                            /** Format: uuid */
                            createdBy: string;
                            /** Format: uuid */
                            updatedBy: string;
                            createdAt: string;
                            updatedAt: string;
                            version: number;
                            authorName: string;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createNotice: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    deviceId: string | null;
                    title: string;
                    text: string;
                    /** @enum {string} */
                    priority: "INFO" | "WARNING" | "URGENT";
                    /** @enum {string} */
                    state: "DRAFT" | "PUBLISHED" | "ARCHIVED";
                    /** Format: date-time */
                    validFrom: string;
                    validUntil: string | null;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateNotice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    deviceId: string | null;
                    title: string;
                    text: string;
                    /** @enum {string} */
                    priority: "INFO" | "WARNING" | "URGENT";
                    /** @enum {string} */
                    state: "DRAFT" | "PUBLISHED" | "ARCHIVED";
                    /** Format: date-time */
                    validFrom: string;
                    validUntil: string | null;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getReporting: {
        parameters: {
            query: {
                plantId: string;
                from: string;
                to: string;
                deviceId?: string;
                taskGroupId?: string;
                outcome?: "OK" | "MINOR" | "MAJOR" | "INFO";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        plantName: string;
                        timeZone: string;
                        from: string;
                        to: string;
                        reports: number;
                        pendingReviews: number;
                        documented: number;
                        outcomes: {
                            OK: number;
                            MINOR: number;
                            MAJOR: number;
                            INFO: number;
                        };
                        openServiceNow: number;
                        repairedInPeriod: number;
                        daily: {
                            date: string;
                            total: number;
                            faults: number;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listExports: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        filename: string;
                        sha256: string;
                        createdAt: string;
                        mode: string;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createExport: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    id: string;
                    /** @enum {string} */
                    mode: "MATRIX" | "DETAIL";
                    query: {
                        /** Format: uuid */
                        plantId: string;
                        /** Format: date */
                        from: string;
                        /** Format: date */
                        to: string;
                        /** Format: uuid */
                        deviceId?: string;
                        /** Format: uuid */
                        taskGroupId?: string;
                        /** @enum {string} */
                        outcome?: "OK" | "MINOR" | "MAJOR" | "INFO";
                    };
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        filename: string;
                        sha256: string;
                        createdAt: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    downloadExport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        filename: string;
                        base64: string;
                        sha256: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    sendExportToSharePoint: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": Record<string, never>;
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listSharePointDeliveries: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        configured: boolean;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            exportId: string;
                            state: string;
                            attempts: number;
                            lastError: string | null;
                            webUrl: string | null;
                            createdAt: string;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getDeviceVerifications: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        deviceIds: string[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    verifyDeviceQr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    deviceId: string;
                    code: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        deviceIds: string[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getDeviceResources: {
        parameters: {
            query?: {
                occurrenceId?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        files: {
                            /** Format: uuid */
                            id: string;
                            title: string;
                            mime: string;
                            kind: string;
                            createdAt: string;
                        }[];
                        documents: {
                            /** Format: uuid */
                            id: string;
                            title: string;
                            url: string;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    addDeviceFile: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    /** @enum {string} */
                    mime: "image/jpeg" | "image/png";
                    base64: string;
                    /** Format: uuid */
                    occurrenceId?: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        title: string;
                        mime: string;
                        kind: string;
                        createdAt: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    addDeviceDocument: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    /** Format: uri */
                    url: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        title: string;
                        url: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getFieldFile: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        title: string;
                        mime: string;
                        kind: string;
                        createdAt: string;
                        base64: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listAudit: {
        parameters: {
            query?: {
                plantId?: string;
                page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        page: number;
                        total: number;
                        items: {
                            /** Format: uuid */
                            id: string;
                            action: string;
                            /** Format: uuid */
                            entityId: string;
                            actor: string;
                            requestId: string | null;
                            occurredAt: string;
                            beforeJson: string | null;
                            afterJson: string | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listTaskResults: {
        parameters: {
            query?: {
                page?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        page: number;
                        total: number;
                        timeZone: string;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            inspectionId: string;
                            observedAt: string;
                            /** Format: date */
                            businessDate: string;
                            /** @enum {string} */
                            outcome: "OK" | "MINOR" | "MAJOR" | "INFO";
                            name: string;
                            comment: string | null;
                            value: string | null;
                            unit: string | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listTasks: {
        parameters: {
            query: {
                search?: string;
                required?: "required" | "optional";
                lastCheck?: "today" | "week" | "month" | "never";
                taskGroupId?: string;
                deviceId?: string;
                pageSize?: number;
                plantId: string;
                page?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            /** Format: uuid */
                            taskGroupId: string;
                            /** Format: uuid */
                            deviceId: string;
                            groupName: string;
                            deviceName: string;
                            deviceQrCode: string | null;
                            scheduledTomorrow: boolean;
                            latestVersion: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            currentVersion: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            } | null;
                            lastResult: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                inspectionId: string;
                                observedAt: string;
                                /** Format: date */
                                businessDate: string;
                                /** @enum {string} */
                                outcome: "OK" | "MINOR" | "MAJOR" | "INFO";
                                name: string;
                                comment: string | null;
                                value: string | null;
                                unit: string | null;
                            } | null;
                        }[];
                        total: number;
                        page: number;
                        pageSize: number;
                        /** Format: date */
                        today: string;
                        timeZone: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createTask: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    /** Format: uuid */
                    taskGroupId: string;
                    /** Format: uuid */
                    deviceId: string;
                    definition: {
                        /** Format: date */
                        effectiveFromDate: string;
                        enabled: boolean;
                        name: string;
                        instructions: string;
                        required: boolean;
                        /** @enum {string} */
                        valueKind: "NONE" | "NUMBER" | "HOURS";
                        unit: string | null;
                        scale: number | null;
                        /** @enum {string} */
                        scheduleKind: "ONCE" | "RECURRING";
                        intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                        intervalCount: number | null;
                        /** Format: date */
                        anchorDate: string;
                    };
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        effectiveFromDate: string;
                        enabled: boolean;
                        name: string;
                        instructions: string;
                        required: boolean;
                        /** @enum {string} */
                        valueKind: "NONE" | "NUMBER" | "HOURS";
                        unit: string | null;
                        scale: number | null;
                        /** @enum {string} */
                        scheduleKind: "ONCE" | "RECURRING";
                        intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                        intervalCount: number | null;
                        /** Format: date */
                        anchorDate: string;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        taskId: string;
                        revision: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    scheduleTaskTomorrow: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: date */
                    expectedDate: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        taskId: string;
                        /** Format: date */
                        date: string;
                        postponed: boolean;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listTaskVersions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        taskId: string;
                        /** Format: date */
                        today: string;
                        timeZone: string;
                        versions: {
                            /** Format: date */
                            effectiveFromDate: string;
                            enabled: boolean;
                            name: string;
                            instructions: string;
                            required: boolean;
                            /** @enum {string} */
                            valueKind: "NONE" | "NUMBER" | "HOURS";
                            unit: string | null;
                            scale: number | null;
                            /** @enum {string} */
                            scheduleKind: "ONCE" | "RECURRING";
                            intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                            intervalCount: number | null;
                            /** Format: date */
                            anchorDate: string;
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            taskId: string;
                            revision: number;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    publishTaskVersion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: date */
                    effectiveFromDate: string;
                    enabled: boolean;
                    name: string;
                    instructions: string;
                    required: boolean;
                    /** @enum {string} */
                    valueKind: "NONE" | "NUMBER" | "HOURS";
                    unit: string | null;
                    scale: number | null;
                    /** @enum {string} */
                    scheduleKind: "ONCE" | "RECURRING";
                    intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                    intervalCount: number | null;
                    /** Format: date */
                    anchorDate: string;
                    expectedLatestRevision: number;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: date */
                        effectiveFromDate: string;
                        enabled: boolean;
                        name: string;
                        instructions: string;
                        required: boolean;
                        /** @enum {string} */
                        valueKind: "NONE" | "NUMBER" | "HOURS";
                        unit: string | null;
                        scale: number | null;
                        /** @enum {string} */
                        scheduleKind: "ONCE" | "RECURRING";
                        intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                        intervalCount: number | null;
                        /** Format: date */
                        anchorDate: string;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        taskId: string;
                        revision: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    previewTaskDates: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    definition: {
                        /** Format: date */
                        effectiveFromDate: string;
                        enabled: boolean;
                        name: string;
                        instructions: string;
                        required: boolean;
                        /** @enum {string} */
                        valueKind: "NONE" | "NUMBER" | "HOURS";
                        unit: string | null;
                        scale: number | null;
                        /** @enum {string} */
                        scheduleKind: "ONCE" | "RECURRING";
                        intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                        intervalCount: number | null;
                        /** Format: date */
                        anchorDate: string;
                    };
                    /** Format: date */
                    fromDate: string;
                    /** Format: date */
                    toDate: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        dates: string[];
                        timeZone: string;
                        /** Format: date */
                        today: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    submitInspection: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: date */
                    businessDate: string;
                    executions: {
                        /** Format: uuid */
                        id: string;
                        expectedVersion: number;
                    }[];
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        submittedAt: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listInspections: {
        parameters: {
            query: {
                plantId: string;
                page?: number;
                fromDate?: string;
                toDate?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        page: number;
                        total: number;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            plantName: string;
                            /** Format: uuid */
                            performerId: string;
                            performerName: string;
                            reviewState?: string;
                            performerEmail: string | null;
                            /** Format: date */
                            businessDate: string;
                            submittedAt: string;
                            late: boolean;
                            timeZone: string;
                            visibleGroups: number;
                            summary: {
                                total: number;
                                required: number;
                                remainingRequired: number;
                                documented: number;
                                physicallyPerformed: number;
                                ok: number;
                                minor: number;
                                major: number;
                                info: number;
                            };
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getInspection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        plantName: string;
                        /** Format: uuid */
                        performerId: string;
                        performerName: string;
                        reviewState?: string;
                        performerEmail: string | null;
                        /** Format: date */
                        businessDate: string;
                        submittedAt: string;
                        late: boolean;
                        timeZone: string;
                        visibleGroups: number;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        groups: {
                            qrRequired?: boolean;
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            /** Format: uuid */
                            taskGroupId: string;
                            groupName: string;
                            /** Format: uuid */
                            performerId: string;
                            /** Format: uuid */
                            assignmentId: string;
                            /** Format: date */
                            businessDate: string;
                            /** @enum {string} */
                            state: "DRAFT" | "READY" | "SUBMITTED";
                            version: number;
                            startedAt: string;
                            serverTime: string;
                            timeZone: string;
                            dayClosed: boolean;
                            canEdit: boolean;
                            summary: {
                                total: number;
                                required: number;
                                remainingRequired: number;
                                documented: number;
                                physicallyPerformed: number;
                                ok: number;
                                minor: number;
                                major: number;
                                info: number;
                            };
                            items: {
                                occurrenceId: string | null;
                                /** Format: uuid */
                                taskId: string;
                                /** Format: uuid */
                                deviceId: string;
                                deviceName: string;
                                required: boolean;
                                definition: {
                                    /** Format: date */
                                    effectiveFromDate: string;
                                    enabled: boolean;
                                    name: string;
                                    instructions: string;
                                    required: boolean;
                                    /** @enum {string} */
                                    valueKind: "NONE" | "NUMBER" | "HOURS";
                                    unit: string | null;
                                    scale: number | null;
                                    /** @enum {string} */
                                    scheduleKind: "ONCE" | "RECURRING";
                                    intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                    intervalCount: number | null;
                                    /** Format: date */
                                    anchorDate: string;
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    taskId: string;
                                    revision: number;
                                };
                                result: {
                                    outcome: string | null;
                                    comment: string | null;
                                    numericValue: string | null;
                                    readingId: string | null;
                                    observedAt: string | null;
                                    reading?: {
                                        /** Format: uuid */
                                        id: string;
                                        /** Format: uuid */
                                        deviceId: string;
                                        valueHours: string;
                                        decreaseAllowed: boolean;
                                        observedAt: string;
                                        recordedAt: string;
                                        /** Format: uuid */
                                        recordedBy: string;
                                        /** @constant */
                                        source: "MANUAL";
                                        replacesReadingId: string | null;
                                        reason: string | null;
                                        /** Format: uuid */
                                        operationId: string;
                                    };
                                    retainedReading?: {
                                        /** Format: uuid */
                                        id: string;
                                        /** Format: uuid */
                                        deviceId: string;
                                        valueHours: string;
                                        decreaseAllowed: boolean;
                                        observedAt: string;
                                        recordedAt: string;
                                        /** Format: uuid */
                                        recordedBy: string;
                                        /** @constant */
                                        source: "MANUAL";
                                        replacesReadingId: string | null;
                                        reason: string | null;
                                        /** Format: uuid */
                                        operationId: string;
                                    };
                                } | null;
                            }[];
                        }[];
                        readingCorrections: {
                            /** Format: uuid */
                            readingId: string;
                            original: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            };
                            effective: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            };
                            corrections: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            }[];
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listDeviceReadings: {
        parameters: {
            query?: {
                page?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: {
                            original: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            };
                            effective: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            };
                            corrections: {
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                deviceId: string;
                                valueHours: string;
                                decreaseAllowed: boolean;
                                observedAt: string;
                                recordedAt: string;
                                /** Format: uuid */
                                recordedBy: string;
                                /** @constant */
                                source: "MANUAL";
                                replacesReadingId: string | null;
                                reason: string | null;
                                /** Format: uuid */
                                operationId: string;
                            }[];
                        }[];
                        page: number;
                        total: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createDeviceReading: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    operationId: string;
                    valueHours: string;
                    allowDecrease?: boolean;
                    reason?: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        deviceId: string;
                        valueHours: string;
                        decreaseAllowed: boolean;
                        observedAt: string;
                        recordedAt: string;
                        /** Format: uuid */
                        recordedBy: string;
                        /** @constant */
                        source: "MANUAL";
                        replacesReadingId: string | null;
                        reason: string | null;
                        /** Format: uuid */
                        operationId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    correctDeviceReading: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    operationId: string;
                    valueHours: string;
                    allowDecrease?: boolean;
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        deviceId: string;
                        valueHours: string;
                        decreaseAllowed: boolean;
                        observedAt: string;
                        recordedAt: string;
                        /** Format: uuid */
                        recordedBy: string;
                        /** @constant */
                        source: "MANUAL";
                        replacesReadingId: string | null;
                        reason: string | null;
                        /** Format: uuid */
                        operationId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    saveExecutionResults: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                    /** Format: uuid */
                    operationId?: string;
                    /** Format: date-time */
                    capturedAt?: string;
                    items: {
                        /** Format: uuid */
                        occurrenceId: string;
                        outcome: ("OK" | "MINOR" | "MAJOR" | "INFO") | null;
                        comment: string | null;
                        numericValue: string | null;
                        reading?: {
                            /** Format: uuid */
                            operationId: string;
                            valueHours: string;
                            allowDecrease?: boolean;
                            reason?: string;
                        };
                        /** Format: uuid */
                        readingId?: string;
                    }[];
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        qrRequired?: boolean;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        groupName: string;
                        /** Format: uuid */
                        performerId: string;
                        /** Format: uuid */
                        assignmentId: string;
                        /** Format: date */
                        businessDate: string;
                        /** @enum {string} */
                        state: "DRAFT" | "READY" | "SUBMITTED";
                        version: number;
                        startedAt: string;
                        serverTime: string;
                        timeZone: string;
                        dayClosed: boolean;
                        canEdit: boolean;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        items: {
                            occurrenceId: string | null;
                            /** Format: uuid */
                            taskId: string;
                            /** Format: uuid */
                            deviceId: string;
                            deviceName: string;
                            required: boolean;
                            definition: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            result: {
                                outcome: string | null;
                                comment: string | null;
                                numericValue: string | null;
                                readingId: string | null;
                                observedAt: string | null;
                                reading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                                retainedReading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                            } | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    completeExecution: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        qrRequired?: boolean;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        groupName: string;
                        /** Format: uuid */
                        performerId: string;
                        /** Format: uuid */
                        assignmentId: string;
                        /** Format: date */
                        businessDate: string;
                        /** @enum {string} */
                        state: "DRAFT" | "READY" | "SUBMITTED";
                        version: number;
                        startedAt: string;
                        serverTime: string;
                        timeZone: string;
                        dayClosed: boolean;
                        canEdit: boolean;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        items: {
                            occurrenceId: string | null;
                            /** Format: uuid */
                            taskId: string;
                            /** Format: uuid */
                            deviceId: string;
                            deviceName: string;
                            required: boolean;
                            definition: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            result: {
                                outcome: string | null;
                                comment: string | null;
                                numericValue: string | null;
                                readingId: string | null;
                                observedAt: string | null;
                                reading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                                retainedReading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                            } | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    reopenExecution: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        qrRequired?: boolean;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        groupName: string;
                        /** Format: uuid */
                        performerId: string;
                        /** Format: uuid */
                        assignmentId: string;
                        /** Format: date */
                        businessDate: string;
                        /** @enum {string} */
                        state: "DRAFT" | "READY" | "SUBMITTED";
                        version: number;
                        startedAt: string;
                        serverTime: string;
                        timeZone: string;
                        dayClosed: boolean;
                        canEdit: boolean;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        items: {
                            occurrenceId: string | null;
                            /** Format: uuid */
                            taskId: string;
                            /** Format: uuid */
                            deviceId: string;
                            deviceName: string;
                            required: boolean;
                            definition: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            result: {
                                outcome: string | null;
                                comment: string | null;
                                numericValue: string | null;
                                readingId: string | null;
                                observedAt: string | null;
                                reading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                                retainedReading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                            } | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getDailyPlan: {
        parameters: {
            query?: {
                date?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        plantId: string;
                        /** Format: date */
                        date: string;
                        /** Format: date */
                        today: string;
                        serverTime: string;
                        timeZone: string;
                        groups: {
                            /** Format: uuid */
                            id: string;
                            name: string;
                            active: boolean;
                            /** @enum {string} */
                            assignmentStatus: "ASSIGNED" | "UNASSIGNED" | "UNAVAILABLE" | "AMBIGUOUS";
                            performerId: string | null;
                            performerName: string | null;
                            executionId: string | null;
                            version: number | null;
                            state: string | null;
                            canStart: boolean;
                            qrRequired?: boolean;
                            verifiedDeviceIds?: string[];
                            summary: {
                                total: number;
                                required: number;
                                remainingRequired: number;
                                documented: number;
                                physicallyPerformed: number;
                                ok: number;
                                minor: number;
                                major: number;
                                info: number;
                            };
                            items: {
                                occurrenceId: string | null;
                                /** Format: uuid */
                                taskId: string;
                                /** Format: uuid */
                                deviceId: string;
                                deviceName: string;
                                required: boolean;
                                definition: {
                                    /** Format: date */
                                    effectiveFromDate: string;
                                    enabled: boolean;
                                    name: string;
                                    instructions: string;
                                    required: boolean;
                                    /** @enum {string} */
                                    valueKind: "NONE" | "NUMBER" | "HOURS";
                                    unit: string | null;
                                    scale: number | null;
                                    /** @enum {string} */
                                    scheduleKind: "ONCE" | "RECURRING";
                                    intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                    intervalCount: number | null;
                                    /** Format: date */
                                    anchorDate: string;
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    taskId: string;
                                    revision: number;
                                };
                                result: {
                                    outcome: string | null;
                                    comment: string | null;
                                    numericValue: string | null;
                                    readingId: string | null;
                                    observedAt: string | null;
                                    reading?: {
                                        /** Format: uuid */
                                        id: string;
                                        /** Format: uuid */
                                        deviceId: string;
                                        valueHours: string;
                                        decreaseAllowed: boolean;
                                        observedAt: string;
                                        recordedAt: string;
                                        /** Format: uuid */
                                        recordedBy: string;
                                        /** @constant */
                                        source: "MANUAL";
                                        replacesReadingId: string | null;
                                        reason: string | null;
                                        /** Format: uuid */
                                        operationId: string;
                                    };
                                    retainedReading?: {
                                        /** Format: uuid */
                                        id: string;
                                        /** Format: uuid */
                                        deviceId: string;
                                        valueHours: string;
                                        decreaseAllowed: boolean;
                                        observedAt: string;
                                        recordedAt: string;
                                        /** Format: uuid */
                                        recordedBy: string;
                                        /** @constant */
                                        source: "MANUAL";
                                        replacesReadingId: string | null;
                                        reason: string | null;
                                        /** Format: uuid */
                                        operationId: string;
                                    };
                                } | null;
                            }[];
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    startGroupExecution: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": Record<string, never>;
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        qrRequired?: boolean;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        groupName: string;
                        /** Format: uuid */
                        performerId: string;
                        /** Format: uuid */
                        assignmentId: string;
                        /** Format: date */
                        businessDate: string;
                        /** @enum {string} */
                        state: "DRAFT" | "READY" | "SUBMITTED";
                        version: number;
                        startedAt: string;
                        serverTime: string;
                        timeZone: string;
                        dayClosed: boolean;
                        canEdit: boolean;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        items: {
                            occurrenceId: string | null;
                            /** Format: uuid */
                            taskId: string;
                            /** Format: uuid */
                            deviceId: string;
                            deviceName: string;
                            required: boolean;
                            definition: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            result: {
                                outcome: string | null;
                                comment: string | null;
                                numericValue: string | null;
                                readingId: string | null;
                                observedAt: string | null;
                                reading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                                retainedReading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                            } | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getExecution: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        qrRequired?: boolean;
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        plantId: string;
                        /** Format: uuid */
                        taskGroupId: string;
                        groupName: string;
                        /** Format: uuid */
                        performerId: string;
                        /** Format: uuid */
                        assignmentId: string;
                        /** Format: date */
                        businessDate: string;
                        /** @enum {string} */
                        state: "DRAFT" | "READY" | "SUBMITTED";
                        version: number;
                        startedAt: string;
                        serverTime: string;
                        timeZone: string;
                        dayClosed: boolean;
                        canEdit: boolean;
                        summary: {
                            total: number;
                            required: number;
                            remainingRequired: number;
                            documented: number;
                            physicallyPerformed: number;
                            ok: number;
                            minor: number;
                            major: number;
                            info: number;
                        };
                        items: {
                            occurrenceId: string | null;
                            /** Format: uuid */
                            taskId: string;
                            /** Format: uuid */
                            deviceId: string;
                            deviceName: string;
                            required: boolean;
                            definition: {
                                /** Format: date */
                                effectiveFromDate: string;
                                enabled: boolean;
                                name: string;
                                instructions: string;
                                required: boolean;
                                /** @enum {string} */
                                valueKind: "NONE" | "NUMBER" | "HOURS";
                                unit: string | null;
                                scale: number | null;
                                /** @enum {string} */
                                scheduleKind: "ONCE" | "RECURRING";
                                intervalUnit: ("DAY" | "WEEK" | "MONTH" | "YEAR") | null;
                                intervalCount: number | null;
                                /** Format: date */
                                anchorDate: string;
                                /** Format: uuid */
                                id: string;
                                /** Format: uuid */
                                taskId: string;
                                revision: number;
                            };
                            result: {
                                outcome: string | null;
                                comment: string | null;
                                numericValue: string | null;
                                readingId: string | null;
                                observedAt: string | null;
                                reading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                                retainedReading?: {
                                    /** Format: uuid */
                                    id: string;
                                    /** Format: uuid */
                                    deviceId: string;
                                    valueHours: string;
                                    decreaseAllowed: boolean;
                                    observedAt: string;
                                    recordedAt: string;
                                    /** Format: uuid */
                                    recordedBy: string;
                                    /** @constant */
                                    source: "MANUAL";
                                    replacesReadingId: string | null;
                                    reason: string | null;
                                    /** Format: uuid */
                                    operationId: string;
                                };
                            } | null;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listDevices: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                        locationId: string | null;
                        /** Format: uuid */
                        qrIdentifier: string;
                        qrCode: string | null;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createDevice: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    locationId: string | null;
                    code: string;
                    name: string;
                    qrCode?: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                        locationId: string | null;
                        /** Format: uuid */
                        qrIdentifier: string;
                        qrCode: string | null;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateDevice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    locationId: string | null;
                    code: string;
                    name: string;
                    qrCode?: string;
                    active: boolean;
                    expectedVersion: number;
                    qrChangeReason?: string;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                        locationId: string | null;
                        /** Format: uuid */
                        qrIdentifier: string;
                        qrCode: string | null;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listTaskGroups: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createTaskGroup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    code: string;
                    name: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateTaskGroup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                    name: string;
                    active: boolean;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listAssignments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        groupVersion: number;
                        timeZone: string;
                        /** Format: date */
                        today: string;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            plantId: string;
                            /** Format: uuid */
                            taskGroupId: string;
                            /** Format: uuid */
                            performerId: string;
                            validFromDate: string;
                            validToDate: string | null;
                            /** Format: uuid */
                            createdBy: string;
                            createdAt: string;
                            version: number;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listPerformers: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        displayName: string;
                        /** @enum {string} */
                        roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    replaceAssignmentRange: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    performerId: string;
                    /** Format: date */
                    fromDate: string;
                    toDate: string | null;
                    reason: string;
                    expectedGroupVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        groupVersion: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        displayName: string;
                        /** @enum {string} */
                        roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                        plantIds: string[];
                        plants: {
                            /** Format: uuid */
                            id: string;
                            code: string;
                            name: string;
                            timeZone: string;
                            active: boolean;
                            version: number;
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listPlants: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        timeZone: string;
                        active: boolean;
                        version: number;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createPlant: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                    name: string;
                    timeZone: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        timeZone: string;
                        active: boolean;
                        version: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updatePlant: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                    name: string;
                    timeZone: string;
                    active: boolean;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        timeZone: string;
                        active: boolean;
                        version: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listLocations: {
        parameters: {
            query: {
                plantId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    }[];
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createLocation: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    plantId: string;
                    code: string;
                    name: string;
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateLocation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                    name: string;
                    active: boolean;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        code: string;
                        name: string;
                        active: boolean;
                        version: number;
                        /** Format: uuid */
                        plantId: string;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listUsers: {
        parameters: {
            query?: {
                page?: number;
                plantId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        page: number;
                        total: number;
                        items: {
                            /** Format: uuid */
                            id: string;
                            /** Format: uuid */
                            objectId: string;
                            displayName: string;
                            /** @enum {string} */
                            roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                            active: boolean;
                            version: number;
                            editable: boolean;
                            memberships: {
                                /** Format: uuid */
                                plantId: string;
                                active: boolean;
                            }[];
                        }[];
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: uuid */
                    objectId: string;
                    displayName: string;
                    /** @enum {string} */
                    roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                    plantIds: string[];
                };
            };
        };
        responses: {
            /** @description Success */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        tenantId: string;
                        /** Format: uuid */
                        objectId: string;
                        displayName: string;
                        /** @enum {string} */
                        roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                        active: boolean;
                        version: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    displayName: string;
                    /** @enum {string} */
                    roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                    active: boolean;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        id: string;
                        /** Format: uuid */
                        tenantId: string;
                        /** Format: uuid */
                        objectId: string;
                        displayName: string;
                        /** @enum {string} */
                        roleCode: "OPERATOR" | "SUPERVISOR" | "TECHNICIAN" | "MANAGER" | "ADMIN";
                        active: boolean;
                        version: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateMembership: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                plantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    active: boolean;
                    expectedVersion: number;
                };
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** Format: uuid */
                        userId: string;
                        /** Format: uuid */
                        plantId: string;
                        active: boolean;
                        version: number;
                    };
                };
            };
            /** @description Request rejected; no partial mutation committed */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Request rejected; no partial mutation committed */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}
