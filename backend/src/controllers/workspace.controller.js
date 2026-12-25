
import Prisma from "../config/db.js";
import crypto from "node:crypto";
import AppError from "../utils/AppError.js";
import { join } from "node:path";
import { stat } from "node:fs";
import { success } from "zod";

const createWorkspace = async (req, res) => {
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
        throw new AppError("Workspace name is required.", 400);
    }

    const workspaceName = name.trim();

    if (workspaceName.length < 2 || workspaceName.length > 50) {
        throw new AppError(
            "Workspace name must be between 2 and 50 characters.",
            400
        );
    }

    const baseSlug = workspaceName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const slug = `${baseSlug || "workspace"}-${crypto.randomUUID().slice(0, 8)}`;

    const result = await Prisma.$transaction(async (tx) => {
        // 1. Create workspace
        const workspace = await tx.workspace.create({
            data: {
                name: workspaceName,
                slug,
            },
        });

        // 2. Add creator as workspace owner
        const owner = await tx.workspaceMember.create({
            data: {
                userId: req.user.id,
                workspaceId: workspace.id,
                role: "OWNER",
            },
        });

        // 3. Create default general channel
        const generalRoom = await tx.room.create({
            data: {
                name: "general",
                type: "PUBLIC",
                workspaceId: workspace.id,
                createdByMemberId: owner.id,
            },
        });

        // 4. Add owner to general channel
        await tx.roomMember.create({
            data: {
                roomId: generalRoom.id,
                workspaceMemberId: owner.id,
            },
        });

        return { workspace, owner, generalRoom };
    });

    return res.status(201).json({
        success: true,
        message: "Workspace created successfully.",
        data: result,
    });
};

const getListOfAllWorkSpace = async (req, res) => {

    const memberships = await Prisma.workspaceMember.findMany({
        where: {
            userId: req.user.id,
        },
        select: {
            role: true,
            joinedAt: true,
            user: {
                select: {
                    name: true,
                }
            },
            workspace: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    createdAt: true,
                },
            },

        },
        orderBy: {
            joinedAt: "desc"
        },
    });

    const workspaces = memberships.map((membership) => ({
        id: membership.workspace.id,
        workspaceName: membership.workspace.name,
        slug: membership.workspace.slug,
        userName: membership.user.name,
        role: membership.role,
        joinedAt: membership.joinedAt
    }));

    return res.status(200).json({
        success: true,
        message: "Workspaces fetched successfully",
        data: workspaces,
    })

};


const getWorkspaceMembers = async (req, res) => {
    const { workspaceId } = req.params;

    // 1. Check whether the logged-in user belongs to this workspace
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            },
        },
    });

    if (!currentMembership) {
        throw new AppError(
            "You are not a member of this workspace.",
            403
        );
    }

    // 2. Fetch all members of this workspace
    const members = await Prisma.workspaceMember.findMany({
        where: {
            workspaceId,
        },
        select: {
            id: true,
            role: true,
            designation: true,
            department: true,
            joinedAt: true,
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                },
            },
        },
        orderBy: {
            joinedAt: "asc",
        },
    });

    return res.status(200).json({
        success: true,
        message: "Workspace members fetched successfully.",
        data: members,
    });
};

const getWorkspaceById = async (req, res) => {
    const { workspaceId } = req.params;

    // fint the logged-in user membership in this workspace 

    const membership = await Prisma.user.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            }
        },
        select: {
            id: true,
            role: true,
            joinedAt: true,
            workspace: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    createdAt: true,
                }
            }
        },
    })

    // check whether this user belongs to this workspace

    if (!membership) {
        throw new AppError("Workspace not found or you do not have access."),
        404
    }

    return res.status(200).json({
        success: true,
        message: "Workspace fetched successfully",
        data: {
            id: membership.workspaceId,
            name: membership.workspaceName,
            slug: membership.worskspace.slug,
            createdAt: membership.worskspace.createdAt,
            membership: {
                id: membership.id,
                role: membership.role,
                joinedAt: membership.joinedAt,
            }
        }
    })
}

const getWorkSpaceProjects = async (req, res) => {
    const { worskspaceId } = req.params;

    // verify workspace membership
    const currentMembership = await Prisma.workspaceMember.findUnique({
        where: {
            userId_workspaceId: {
                userId: req.user.id,
                workspaceId,
            }
        },
        select: {
            id: true,
            role: true,
        }
    });

    if (!currentMembership) {
        throw new AppError("You are not a member of this workspace"),
        403
    };

    // build project visibility filter 
    const projectFilter = {
        workspaceId,
        OR: [

            // All public project 
            {

                visibility: "PUBLIC",
            },

            // Private project where the user is a project member 

            {
                visibility: "PRIVATE",
                members: {
                    some: {
                        workspaceMemberId: currentMembership.id,
                    },
                },
            },

        ],
    };


    // Workspace owner can see every project
    if (currentMembership.role === "OWNER") {
        delete projectFilter.OR;
    }

    // fetch project 

    const project = await Prisma.project.findMany({
        where: projectFilter,
        select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            status: true,
            startDate: true,
            dueDate: true,
            createdBy: {
                select: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            avatar: true,
                        }
                    }
                }
            },
            _count: {
                select: {
                    members: true,
                    tasks: true,
                }
            }

        },
        orderBy: {
            createdAt: "desc",
        }

    })

    return res.status(200).json({
        success: true,
        message: "Workspace projects fetched successfully.",
        data: projects,
    });

}

const getWorkSpaceOverview = async(req,res)=>{
    const {worskspaceId} = req.params;

    const currentMembership= await Prisma.workspaceMember.findUnique({
        where :{
            userId_workspaceId: {
                userId: req.user.id,
                worskspaceId,
            }
        },
        select:{
            id:true,
            role:true,
        }

    });


    if(!currentMembership){
        throw new AppError ("You are not a member of this workspace",
            403
        );
    };

    // build project visibility 

    const projectFilter = {
         workspaceId,
         OR:[
            {visibility:"PUBLIC"},
            {visibility:"PRIVATE",
                members:{
                    some:{
                        workspaceMemberId:currentMembership.id
                    }
                }
            }
         ],
    };


    // owner can see all projct
    if(currentMembership.role==="OWNER"){
        delete projectFilter.OR;
    }

    // FETCH COUNTS 

    const [totalMembers, totalProjects, activeProjects, inactveProjects, completedProjects]= await Promise.all([
        Prisma.workspaceMember.count({
            where:{workspaceId},
        }),
        Prisma.project.count({
            where:projectFilter,
        }),
        Prisma.project.count({
            where:{
                ...projectFilter,
                status:"ACTIVE"
            }
        }),
         Prisma.project.count({
            where:{
                ...projectFilter,
                status:"INACTIVE"
            }
        }),
         Prisma.project.count({
            where:{
                ...projectFilter,
                status:"COMPLETED"
            }
        }),
        
    ]);
    
    res.status(200).json({
        success:true,
        message:"Workspace overview fetched successfully",
        data:{
            totalMembers,
            totalMembers,
            activeProjects,
            inactveProjects,
            completedProjects,
        }
    })


}


export default {
    createWorkspace,
    getListOfAllWorkSpace,
    getWorkspaceMembers,
    getWorkspaceById,
    getWorkSpaceProjects,
    getWorkSpaceOverview,
};