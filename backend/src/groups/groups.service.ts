import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const groups = await this.prisma.group.findMany({
      orderBy: {
        code: 'asc',
      },
      include: {
        teams: {
          include: {
            team: true,
          },
          orderBy: {
            team: {
              sortOrder: 'asc',
            },
          },
        },
      },
    });

    return groups.map((group) => ({
      id: group.id,
      code: group.code,
      name: group.name,
      teams: group.teams.map((groupTeam) => ({
        id: groupTeam.team.id,
        code: groupTeam.team.code,
        name: groupTeam.team.name,
        imagePath: groupTeam.team.imagePath,
        groupCode: groupTeam.team.groupCode,
        sortOrder: groupTeam.team.sortOrder,
      })),
    }));
  }
}
