import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getAllOrders, updateOrderStatus, updateTracking } from "@/lib/orders";
import type { Order } from "@/types/order";
import { Loader2, Package, Truck, CheckCircle2, XCircle, Clock, Search } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const statusColors = {
  pending: "bg-yellow-500/20 text-yellow-500 border-yellow-500/50",
  processing: "bg-blue-500/20 text-blue-500 border-blue-500/50",
  shipped: "bg-purple-500/20 text-purple-500 border-purple-500/50",
  delivered: "bg-green-500/20 text-green-500 border-green-500/50",
  cancelled: "bg-red-500/20 text-red-500 border-red-500/50",
};

const statusIcons = {
  pending: Clock,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle2,
  cancelled: XCircle,
};

const AdminPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingCarrier, setTrackingCarrier] = useState("");

  const { data: ordersResult, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: getAllOrders,
  });

  const orders = ordersResult?.orders || [];

  const filteredOrders = orders.filter((order) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      order.id.toLowerCase().includes(searchLower) ||
      order.customer_name.toLowerCase().includes(searchLower) ||
      order.customer_email.toLowerCase().includes(searchLower) ||
      order.tracking_number?.toLowerCase().includes(searchLower) ||
      order.status.toLowerCase().includes(searchLower)
    );
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: Order["status"] }) =>
      updateOrderStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order status updated");
    },
    onError: (error: Error) => {
      toast.error("Failed to update status", { description: error.message });
    },
  });

  const updateTrackingMutation = useMutation({
    mutationFn: ({ orderId, trackingNumber, trackingCarrier }: { orderId: string; trackingNumber: string; trackingCarrier: string }) =>
      updateTracking(orderId, { tracking_number: trackingNumber, tracking_carrier: trackingCarrier }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setSelectedOrder(null);
      setTrackingNumber("");
      setTrackingCarrier("");
      toast.success("Tracking updated and email sent to customer");
    },
    onError: (error: Error) => {
      toast.error("Failed to update tracking", { description: error.message });
    },
  });

  const handleUpdateTracking = () => {
    if (!selectedOrder || !trackingNumber || !trackingCarrier) {
      toast.error("Please fill in all tracking fields");
      return;
    }

    updateTrackingMutation.mutate({
      orderId: selectedOrder.id,
      trackingNumber,
      trackingCarrier,
    });
  };

  const handleStatusChange = (orderId: string, newStatus: Order["status"]) => {
    updateStatusMutation.mutate({ orderId, status: newStatus });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">Order Management</h1>
          <p className="text-muted-foreground font-body">Manage orders, update status, and add tracking information</p>
        </div>

        {/* Search */}
        <Card className="p-4 mb-6 border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by order ID, customer name, email, or tracking number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-secondary border-border"
            />
          </div>
        </Card>

        {/* Orders Table */}
        <Card className="border-border">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground font-body">No orders found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tracking</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const StatusIcon = statusIcons[order.status];
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                        <TableCell className="font-body">{order.customer_name}</TableCell>
                        <TableCell className="font-body text-sm">{order.customer_email}</TableCell>
                        <TableCell className="font-body text-sm">{order.items.length} item(s)</TableCell>
                        <TableCell className="font-body font-semibold">${order.total_amount.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge className={statusColors[order.status]}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {order.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {order.tracking_number ? (
                            <div className="text-xs font-body">
                              <div className="font-semibold">{order.tracking_carrier}</div>
                              <div className="text-muted-foreground font-mono">{order.tracking_number}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">Not shipped</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-body text-muted-foreground">
                          {format(new Date(order.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Select
                              value={order.status}
                              onValueChange={(value) => handleStatusChange(order.id, value as Order["status"])}
                            >
                              <SelectTrigger className="w-32 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="processing">Processing</SelectItem>
                                <SelectItem value="shipped">Shipped</SelectItem>
                                <SelectItem value="delivered">Delivered</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>

                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedOrder(order);
                                    setTrackingNumber(order.tracking_number || "");
                                    setTrackingCarrier(order.tracking_carrier || "");
                                  }}
                                  className="text-xs"
                                >
                                  <Truck className="w-3 h-3 mr-1" />
                                  Tracking
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Update Tracking Information</DialogTitle>
                                  <DialogDescription>
                                    Enter tracking details for order {order.id.slice(0, 8)}. An email will be sent to the customer.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div>
                                    <Label htmlFor="carrier">Carrier</Label>
                                    <Select value={trackingCarrier} onValueChange={setTrackingCarrier}>
                                      <SelectTrigger id="carrier">
                                        <SelectValue placeholder="Select carrier" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="USPS">USPS</SelectItem>
                                        <SelectItem value="UPS">UPS</SelectItem>
                                        <SelectItem value="FedEx">FedEx</SelectItem>
                                        <SelectItem value="DHL">DHL</SelectItem>
                                        <SelectItem value="Other">Other</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div>
                                    <Label htmlFor="tracking">Tracking Number</Label>
                                    <Input
                                      id="tracking"
                                      value={trackingNumber}
                                      onChange={(e) => setTrackingNumber(e.target.value)}
                                      placeholder="Enter tracking number"
                                    />
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedOrder(null);
                                      setTrackingNumber("");
                                      setTrackingCarrier("");
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    onClick={handleUpdateTracking}
                                    disabled={updateTrackingMutation.isPending || !trackingNumber || !trackingCarrier}
                                  >
                                    {updateTrackingMutation.isPending ? (
                                      <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Updating...
                                      </>
                                    ) : (
                                      "Update & Send Email"
                                    )}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminPage;
