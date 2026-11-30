package tags

import (
	"context"
	"errors"
	"log"

	pb "github.com/tribbae/backend/gen/tribbae/v1"
	"github.com/tribbae/backend/internal/interceptor"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

type Handler struct {
	pb.UnimplementedTagServiceServer
	svc *Service
}

func NewHandler(svc *Service) *Handler { return &Handler{svc: svc} }

func toStatus(op string, err error) error {
	switch {
	case errors.Is(err, ErrInvalidInput):
		return status.Error(codes.InvalidArgument, err.Error())
	case errors.Is(err, ErrNotFound):
		return status.Error(codes.NotFound, err.Error())
	default:
		log.Printf("tags: %s: %v", op, err)
		return status.Errorf(codes.Internal, "failed to %s", op)
	}
}

func user(ctx context.Context) (string, error) {
	id, err := interceptor.UserIDFromContext(ctx)
	if err != nil {
		return "", status.Error(codes.Unauthenticated, "unauthenticated")
	}
	return id, nil
}

func category(c pb.LinkCategory) string { return c.String() }

func toProto(s *Set) *pb.TagSet {
	out := &pb.TagSet{
		Category:        pb.LinkCategory(pb.LinkCategory_value[s.Category]),
		Customized:      s.Customized,
		ImportedMatched: int32(s.ImportedMatched),
		ImportedAdded:   int32(s.ImportedAdded),
		Tags:            make([]*pb.TagSetEntry, 0, len(s.Tags)),
	}
	for _, t := range s.Tags {
		out.Tags = append(out.Tags, &pb.TagSetEntry{Key: t.Key, Label: t.Label, Hidden: t.Hidden, AddedBy: t.AddedBy})
	}
	return out
}

func (h *Handler) GetTagSets(ctx context.Context, _ *pb.GetTagSetsRequest) (*pb.GetTagSetsResponse, error) {
	userID, err := user(ctx)
	if err != nil {
		return nil, err
	}
	sets, err := h.svc.Sets(ctx, userID)
	if err != nil {
		return nil, toStatus("get tag sets", err)
	}
	out := &pb.GetTagSetsResponse{Sets: make([]*pb.TagSet, 0, len(sets))}
	for _, s := range sets {
		out.Sets = append(out.Sets, toProto(s))
	}
	return out, nil
}

func (h *Handler) UpdateTagSet(ctx context.Context, req *pb.UpdateTagSetRequest) (*pb.UpdateTagSetResponse, error) {
	userID, err := user(ctx)
	if err != nil {
		return nil, err
	}
	in := make([]Tag, 0, len(req.Tags))
	for _, t := range req.Tags {
		in = append(in, Tag{Key: t.Key, Label: t.Label, Hidden: t.Hidden})
	}
	set, err := h.svc.Update(ctx, userID, category(req.Category), in, req.Reset_)
	if err != nil {
		return nil, toStatus("update tag set", err)
	}
	return &pb.UpdateTagSetResponse{Set: toProto(set)}, nil
}

func (h *Handler) RenameTag(ctx context.Context, req *pb.RenameTagRequest) (*pb.RenameTagResponse, error) {
	userID, err := user(ctx)
	if err != nil {
		return nil, err
	}
	set, merged, n, err := h.svc.Rename(ctx, userID, category(req.Category), req.From, req.To)
	if err != nil {
		return nil, toStatus("rename tag", err)
	}
	return &pb.RenameTagResponse{Set: toProto(set), Merged: merged, UpdatedLinks: int32(n)}, nil
}

func (h *Handler) SuggestTags(ctx context.Context, req *pb.SuggestTagsRequest) (*pb.SuggestTagsResponse, error) {
	userID, err := user(ctx)
	if err != nil {
		return nil, err
	}
	if len(req.Title) > 500 || len(req.Description) > 5000 || len(req.Hints) > 10 {
		return nil, status.Error(codes.InvalidArgument, "request too long")
	}
	keys, err := h.svc.Suggest(ctx, userID, category(req.Category), req.Title, req.Description, req.Hints)
	if err != nil {
		return nil, toStatus("suggest tags", err)
	}
	return &pb.SuggestTagsResponse{Keys: keys}, nil
}

func (h *Handler) GetCommunityTags(ctx context.Context, req *pb.GetCommunityTagsRequest) (*pb.GetCommunityTagsResponse, error) {
	list, err := h.svc.CommunityTags(ctx, category(req.Category))
	if err != nil {
		return nil, toStatus("get community tags", err)
	}
	out := &pb.GetCommunityTagsResponse{Tags: make([]*pb.CommunityTag, 0, len(list))}
	for _, t := range list {
		out.Tags = append(out.Tags, &pb.CommunityTag{Key: t.Key, Label: t.Label, Count: int32(t.Count)})
	}
	return out, nil
}
